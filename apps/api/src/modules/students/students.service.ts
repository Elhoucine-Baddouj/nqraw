import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, count, eq, ilike, ne, or } from "drizzle-orm";
import { DATABASE_CONNECTION } from "../../database/database.module";
import { auditLog, students, type Database, type Student } from "@bac/db";
import type { StudentAdminListQuery, StudentCreateInput, StudentUpdateInput } from "@bac/shared";
import { AuthService } from "../auth/auth.service";

@Injectable()
export class StudentsService {
  constructor(
    @Inject(DATABASE_CONNECTION) private readonly db: Database,
    private readonly authService: AuthService,
  ) {}

  async list(query: StudentAdminListQuery): Promise<{ items: Student[]; total: number; page: number; pageSize: number }> {
    const conditions = [];
    if (query.filiere) {
      conditions.push(eq(students.filiere, query.filiere));
    }
    if (query.search) {
      const pattern = `%${query.search}%`;
      conditions.push(or(ilike(students.fullName, pattern), ilike(students.username, pattern)));
    }
    const where = conditions.length ? and(...conditions) : undefined;

    const [items, [{ value: total }]] = await Promise.all([
      this.db
        .select()
        .from(students)
        .where(where)
        .orderBy(students.fullName)
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      this.db.select({ value: count() }).from(students).where(where),
    ]);

    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  private async getOrThrow(id: string): Promise<Student> {
    const [student] = await this.db.select().from(students).where(eq(students.id, id)).limit(1);
    if (!student) {
      throw new NotFoundException({ error: { code: "STUDENT_NOT_FOUND", message: "No such student" } });
    }
    return student;
  }

  private async isUsernameTakenByOther(username: string, exceptId?: string): Promise<boolean> {
    const conditions = [eq(students.username, username)];
    if (exceptId) {
      conditions.push(ne(students.id, exceptId));
    }
    const [existing] = await this.db
      .select({ id: students.id })
      .from(students)
      .where(and(...conditions))
      .limit(1);
    return Boolean(existing);
  }

  private async isGmailTakenByOther(gmail: string, exceptId?: string): Promise<boolean> {
    const conditions = [eq(students.gmail, gmail)];
    if (exceptId) {
      conditions.push(ne(students.id, exceptId));
    }
    const [existing] = await this.db
      .select({ id: students.id })
      .from(students)
      .where(and(...conditions))
      .limit(1);
    return Boolean(existing);
  }

  private async recordAudit(actorAdminId: string, action: string, targetId: string, metadata: Record<string, unknown>) {
    await this.db.insert(auditLog).values({ actorAdminId, action, targetType: "student", targetId, metadata });
  }

  async create(input: StudentCreateInput, adminId: string): Promise<Student> {
    if (await this.isUsernameTakenByOther(input.username)) {
      throw new ConflictException({ error: { code: "USERNAME_TAKEN", message: "This username is already taken" } });
    }
    if (await this.isGmailTakenByOther(input.gmail)) {
      throw new ConflictException({
        error: { code: "GMAIL_TAKEN", message: "This Gmail address is already used by another account" },
      });
    }

    const passwordHash = await this.authService.hashPassword(input.password);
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
        // L'admin a déjà vérifié l'identité de l'élève en créant le compte lui-même : pas besoin
        // de repasser par le code de vérification par e-mail (qui dépend de SMTP, cf. self-signup).
        emailVerifiedAt: new Date(),
      })
      .returning();

    await this.recordAudit(adminId, "student.created", student.id, { username: student.username });
    return student;
  }

  async update(id: string, input: StudentUpdateInput, adminId: string): Promise<Student> {
    const existing = await this.getOrThrow(id);

    if (input.username && (await this.isUsernameTakenByOther(input.username, id))) {
      throw new ConflictException({ error: { code: "USERNAME_TAKEN", message: "This username is already taken" } });
    }
    if (input.gmail && (await this.isGmailTakenByOther(input.gmail, id))) {
      throw new ConflictException({
        error: { code: "GMAIL_TAKEN", message: "This Gmail address is already used by another account" },
      });
    }

    const [updated] = await this.db
      .update(students)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(students.id, id))
      .returning();

    await this.recordAudit(adminId, "student.updated", id, { fields: Object.keys(input), previousUsername: existing.username });
    return updated;
  }

  async changePassword(id: string, newPassword: string, adminId: string): Promise<void> {
    const existing = await this.getOrThrow(id);
    const passwordHash = await this.authService.hashPassword(newPassword);
    await this.db
      .update(students)
      .set({
        passwordHash,
        authProvider: "local",
        sessionVersion: existing.sessionVersion + 1,
        updatedAt: new Date(),
      })
      .where(eq(students.id, id));
    await this.recordAudit(adminId, "student.password_reset", id, {});
  }

  async delete(id: string, adminId: string): Promise<void> {
    const existing = await this.getOrThrow(id);
    await this.db.delete(students).where(eq(students.id, id));
    await this.recordAudit(adminId, "student.deleted", id, { username: existing.username, fullName: existing.fullName });
  }
}
