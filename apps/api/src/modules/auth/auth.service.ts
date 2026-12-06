import { ConflictException, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import * as argon2 from "argon2";
import { DATABASE_CONNECTION, type Database } from "../../database/database.module";
import { admins, students, type Admin, type Student } from "../../database/schema";
import { TokenService } from "./token.service";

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
    username: string,
    password: string,
    opts: { adminSessionActive: boolean },
  ): Promise<{ token: string; student: Student }> {
    if (opts.adminSessionActive) {
      throw new ConflictException({
        error: {
          code: "ADMIN_SESSION_ACTIVE",
          message: "An admin session is active in this browser. Sign out of it first.",
        },
      });
    }

    const [student] = await this.db.select().from(students).where(eq(students.username, username)).limit(1);
    if (!student || !(await argon2.verify(student.passwordHash, password))) {
      throw new UnauthorizedException({
        error: { code: "INVALID_CREDENTIALS", message: "Invalid username or password" },
      });
    }

    const token = this.tokenService.sign({
      sub: student.id,
      role: "student",
      sessionVersion: student.sessionVersion,
    });

    return { token, student };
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
}
