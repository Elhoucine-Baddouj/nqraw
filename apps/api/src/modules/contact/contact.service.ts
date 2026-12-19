import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { students, type Database } from "@bac/db";
import type { ContactMessageInput } from "@bac/shared";
import { DATABASE_CONNECTION } from "../../database/database.module";
import { MailService } from "../mail/mail.service";

@Injectable()
export class ContactService {
  constructor(
    @Inject(DATABASE_CONNECTION) private readonly db: Database,
    private readonly mailService: MailService,
  ) {}

  async sendMessage(studentId: string, input: ContactMessageInput): Promise<void> {
    const [student] = await this.db.select().from(students).where(eq(students.id, studentId)).limit(1);
    if (!student) {
      throw new NotFoundException({ error: { code: "STUDENT_NOT_FOUND", message: "Student not found" } });
    }
    await this.mailService.sendContactMessage(
      { fullName: student.fullName, gmail: student.gmail, username: student.username },
      input,
    );
  }
}
