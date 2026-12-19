import { Body, Controller, HttpCode, Post, UseGuards } from "@nestjs/common";
import { contactMessageSchema, type ContactMessageInput } from "@bac/shared";
import { StudentAuthGuard } from "../auth/guards/student-auth.guard";
import { CurrentStudentId } from "../auth/decorators/current-student.decorator";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ContactService } from "./contact.service";

@Controller("api/v1/contact")
@UseGuards(StudentAuthGuard)
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  @Post()
  @HttpCode(200)
  async sendMessage(
    @Body(new ZodValidationPipe(contactMessageSchema)) body: ContactMessageInput,
    @CurrentStudentId() studentId: string,
  ) {
    await this.contactService.sendMessage(studentId, body);
    return { ok: true };
  }
}
