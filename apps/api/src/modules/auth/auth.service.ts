import { randomInt } from "node:crypto";
import { ConflictException, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import * as argon2 from "argon2";
import { DATABASE_CONNECTION } from "../../database/database.module";
import { admins, students, type Admin, type Database, type Student } from "@bac/db";
import { TokenService } from "./token.service";
import { EMAIL_VERIFICATION_CODE_TTL_SECONDS, EMAIL_VERIFICATION_MAX_ATTEMPTS } from "./auth.constants";
import type { Filiere, StudentCreateInput } from "@bac/shared";

export interface PendingEmailVerification {
  status: "pending";
  pendingToken: string;
  gmail: string;
  code: string;
}

export interface VerifiedStudentAuth {
  status: "verified";
  token: string;
  student: Student;
}

export type StudentAuthResult = VerifiedStudentAuth | PendingEmailVerification;

/** Paramètres Argon2id — ADR-0007. À recalibrer après mesure sur l'infra de production réelle. */
const ARGON2_OPTIONS: argon2.Options = {
  type: argon2.argon2id,
  memoryCost: 19 * 1024,
  timeCost: 2,
  parallelism: 1,
};

@Injectable()
export class AuthService {
  constructor(
    @Inject(DATABASE_CONNECTION) private readonly db: Database,
    private readonly tokenService: TokenService,
  ) {}

  async hashPassword(plain: string): Promise<string> {
    return argon2.hash(plain, ARGON2_OPTIONS);
  }

  async studentLogin(
    gmail: string,
    password: string,
    opts: { adminSessionActive: boolean },
  ): Promise<StudentAuthResult> {
    if (opts.adminSessionActive) {
      throw new ConflictException({
        error: {
          code: "ADMIN_SESSION_ACTIVE",
          message: "An admin session is active in this browser. Sign out of it first.",
        },
      });
    }

    const student = await this.findStudentByGmail(gmail);
    if (!student || !student.passwordHash || !(await argon2.verify(student.passwordHash, password))) {
      throw new UnauthorizedException({
        error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" },
      });
    }

    if (!student.emailVerifiedAt) {
      const code = await this.issueVerificationCode(student.id);
      const pendingToken = this.createPendingVerificationToken(student.id);
      return { status: "pending", pendingToken, gmail: student.gmail, code };
    }

    const token = this.issueStudentSessionToken(student);
    return { status: "verified", token, student };
  }

  /** Jamais de cookie de session ici : le compte reste sans accès tant que le code n'est pas confirmé. */
  async studentSignup(
    input: StudentCreateInput,
    opts: { adminSessionActive: boolean },
  ): Promise<PendingEmailVerification> {
    if (opts.adminSessionActive) {
      throw new ConflictException({
        error: {
          code: "ADMIN_SESSION_ACTIVE",
          message: "An admin session is active in this browser. Sign out of it first.",
        },
      });
    }

    if (await this.isUsernameTaken(input.username)) {
      throw new ConflictException({
        error: { code: "USERNAME_TAKEN", message: "This username is already taken" },
      });
    }

    if (await this.findStudentByGmail(input.gmail)) {
      throw new ConflictException({
        error: { code: "GMAIL_TAKEN", message: "This Gmail address is already used by another account" },
      });
    }

    const passwordHash = await this.hashPassword(input.password);
    const [student] = await this.db
      .insert(students)
      .values({
        fullName: input.fullName,
        phoneNumber: input.phoneNumber,
        gmail: input.gmail,
        username: input.username,
        passwordHash,
        authProvider: "local",
        filiere: input.filiere,
      })
      .returning();

    const code = await this.issueVerificationCode(student.id);
    const pendingToken = this.createPendingVerificationToken(student.id);
    return { status: "pending", pendingToken, gmail: student.gmail, code };
  }

  createPendingVerificationToken(studentId: string): string {
    return this.tokenService.signEmailVerificationPending({ studentId });
  }

  /** Génère et persiste un nouveau code à 6 chiffres (10 min), remet le compteur d'essais à zéro. */
  private async issueVerificationCode(studentId: string): Promise<string> {
    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
    const expiresAt = new Date(Date.now() + EMAIL_VERIFICATION_CODE_TTL_SECONDS * 1000);
    await this.db
      .update(students)
      .set({ emailVerificationCode: code, emailVerificationCodeExpiresAt: expiresAt, emailVerificationAttempts: 0, updatedAt: new Date() })
      .where(eq(students.id, studentId));
    return code;
  }

  /** Confirme le code et, si correct, émet directement la session (l'élève entre dans l'app). */
  async verifyEmailCode(pendingToken: string, code: string): Promise<{ token: string; student: Student }> {
    let payload;
    try {
      payload = this.tokenService.verifyEmailVerificationPending(pendingToken);
    } catch {
      throw new UnauthorizedException({
        error: { code: "VERIFY_TOKEN_INVALID", message: "This verification session expired. Please sign in again." },
      });
    }

    const student = await this.getStudentById(payload.studentId);
    if (!student) {
      throw new UnauthorizedException({
        error: { code: "VERIFY_TOKEN_INVALID", message: "This verification session expired. Please sign in again." },
      });
    }

    if (student.emailVerifiedAt) {
      return { token: this.issueStudentSessionToken(student), student };
    }

    if (!student.emailVerificationCode || !student.emailVerificationCodeExpiresAt || student.emailVerificationCodeExpiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException({
        error: { code: "VERIFY_CODE_EXPIRED", message: "This code has expired. Request a new one." },
      });
    }

    if (student.emailVerificationAttempts >= EMAIL_VERIFICATION_MAX_ATTEMPTS) {
      throw new UnauthorizedException({
        error: { code: "VERIFY_TOO_MANY_ATTEMPTS", message: "Too many incorrect attempts. Request a new code." },
      });
    }

    if (student.emailVerificationCode !== code) {
      await this.db
        .update(students)
        .set({ emailVerificationAttempts: student.emailVerificationAttempts + 1 })
        .where(eq(students.id, student.id));
      throw new UnauthorizedException({
        error: { code: "VERIFY_CODE_INCORRECT", message: "Incorrect code. Please try again." },
      });
    }

    const [verified] = await this.db
      .update(students)
      .set({
        emailVerifiedAt: new Date(),
        emailVerificationCode: null,
        emailVerificationCodeExpiresAt: null,
        emailVerificationAttempts: 0,
        updatedAt: new Date(),
      })
      .where(eq(students.id, student.id))
      .returning();

    return { token: this.issueStudentSessionToken(verified), student: verified };
  }

  async resendVerificationCode(pendingToken: string): Promise<{ gmail: string; code: string | null; alreadyVerified: boolean }> {
    let payload;
    try {
      payload = this.tokenService.verifyEmailVerificationPending(pendingToken);
    } catch {
      throw new UnauthorizedException({
        error: { code: "VERIFY_TOKEN_INVALID", message: "This verification session expired. Please sign in again." },
      });
    }

    const student = await this.getStudentById(payload.studentId);
    if (!student) {
      throw new UnauthorizedException({
        error: { code: "VERIFY_TOKEN_INVALID", message: "This verification session expired. Please sign in again." },
      });
    }

    if (student.emailVerifiedAt) {
      return { gmail: student.gmail, code: null, alreadyVerified: true };
    }

    const code = await this.issueVerificationCode(student.id);
    return { gmail: student.gmail, code, alreadyVerified: false };
  }

  async adminLogin(
    username: string,
    password: string,
    opts: { studentSessionActive: boolean },
  ): Promise<{ token: string; admin: Admin }> {
    if (opts.studentSessionActive) {
      throw new ConflictException({
        error: {
          code: "STUDENT_SESSION_ACTIVE",
          message: "A student session is active in this browser. Sign out of it first.",
        },
      });
    }

    const [admin] = await this.db.select().from(admins).where(eq(admins.username, username)).limit(1);
    if (!admin || !(await argon2.verify(admin.passwordHash, password))) {
      throw new UnauthorizedException({
        error: { code: "INVALID_CREDENTIALS", message: "Invalid username or password" },
      });
    }

    const token = this.tokenService.sign({
      sub: admin.id,
      role: "admin",
      sessionVersion: admin.sessionVersion,
    });

    return { token, admin };
  }

  async getStudentById(id: string): Promise<Student | undefined> {
    const [student] = await this.db.select().from(students).where(eq(students.id, id)).limit(1);
    return student;
  }

  async getAdminById(id: string): Promise<Admin | undefined> {
    const [admin] = await this.db.select().from(admins).where(eq(admins.id, id)).limit(1);
    return admin;
  }

  async findStudentByGoogleSub(googleSub: string): Promise<Student | undefined> {
    const [student] = await this.db.select().from(students).where(eq(students.googleSub, googleSub)).limit(1);
    return student;
  }

  async findStudentByGmail(gmail: string): Promise<Student | undefined> {
    const [student] = await this.db.select().from(students).where(eq(students.gmail, gmail)).limit(1);
    return student;
  }

  /** Lie un compte élève local existant au `sub` Google — Google a prouvé la propriété du gmail (email_verified), donc on marque aussi l'email vérifié. */
  async linkGoogleToStudent(studentId: string, googleSub: string): Promise<void> {
    await this.db
      .update(students)
      .set({ googleSub, emailVerifiedAt: new Date(), updatedAt: new Date() })
      .where(eq(students.id, studentId));
  }

  async isUsernameTaken(username: string): Promise<boolean> {
    const [existing] = await this.db.select({ id: students.id }).from(students).where(eq(students.username, username)).limit(1);
    return Boolean(existing);
  }

  async createStudentFromGoogleSignup(input: {
    googleSub: string;
    gmail: string;
    fullName: string;
    username: string;
    phoneNumber: string;
    filiere: Filiere;
  }): Promise<Student> {
    const [student] = await this.db
      .insert(students)
      .values({
        fullName: input.fullName,
        phoneNumber: input.phoneNumber,
        gmail: input.gmail,
        username: input.username,
        passwordHash: null,
        authProvider: "google",
        googleSub: input.googleSub,
        filiere: input.filiere,
        emailVerifiedAt: new Date(),
      })
      .returning();
    return student;
  }

  issueStudentSessionToken(student: Student): string {
    return this.tokenService.sign({
      sub: student.id,
      role: "student",
      sessionVersion: student.sessionVersion,
    });
  }

  /**
   * Génère un jeton de réinitialisation si un compte LOCAL correspond à ce gmail — ne révèle
   * jamais au niveau de l'appelant si le compte existe (contrôle anti-énumération fait par le
   * controller, qui répond toujours pareil).
   */
  async createPasswordResetTokenForGmail(gmail: string): Promise<string | undefined> {
    const student = await this.findStudentByGmail(gmail);
    if (!student || student.authProvider !== "local") {
      return undefined;
    }
    return this.tokenService.signPasswordReset({
      studentId: student.id,
      sessionVersionAtIssue: student.sessionVersion,
    });
  }

  async resetPasswordWithToken(token: string, newPassword: string): Promise<void> {
    let payload;
    try {
      payload = this.tokenService.verifyPasswordReset(token);
    } catch {
      throw new UnauthorizedException({
        error: { code: "RESET_TOKEN_INVALID", message: "This reset link is invalid or expired" },
      });
    }

    const student = await this.getStudentById(payload.studentId);
    if (!student || student.sessionVersion !== payload.sessionVersionAtIssue) {
      throw new UnauthorizedException({
        error: { code: "RESET_TOKEN_INVALID", message: "This reset link is invalid or expired" },
      });
    }

    const passwordHash = await this.hashPassword(newPassword);
    await this.db
      .update(students)
      .set({ passwordHash, sessionVersion: student.sessionVersion + 1, updatedAt: new Date() })
      .where(eq(students.id, student.id));
  }
}
