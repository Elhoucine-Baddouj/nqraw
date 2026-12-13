import { Body, Controller, HttpCode, Post, UseGuards } from "@nestjs/common";
import { assistantAskSchema, assistantQcmSchema, type AssistantAskInput, type AssistantQcmInput } from "@bac/shared";
import { StudentAuthGuard } from "../auth/guards/student-auth.guard";
import { CurrentStudentId } from "../auth/decorators/current-student.decorator";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { AssistantService } from "./assistant.service";

@Controller("api/v1/assistant")
@UseGuards(StudentAuthGuard)
export class AssistantController {
  constructor(private readonly assistantService: AssistantService) {}

  @Post("ask")
  @HttpCode(200)
  async ask(
    @Body(new ZodValidationPipe(assistantAskSchema)) body: AssistantAskInput,
    @CurrentStudentId() studentId: string,
  ) {
    return this.assistantService.ask(studentId, body.question);
  }

  @Post("qcm")
  @HttpCode(200)
  async qcm(
    @Body(new ZodValidationPipe(assistantQcmSchema)) body: AssistantQcmInput,
    @CurrentStudentId() studentId: string,
  ) {
    return this.assistantService.generateQcm(studentId, body.sourceText, body.questionCount);
  }
}
