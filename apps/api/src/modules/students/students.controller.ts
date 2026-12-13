import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import {
  studentAdminListQuerySchema,
  studentCreateSchema,
  studentPasswordResetSchema,
  studentUpdateSchema,
  type StudentAdminListQuery,
  type StudentCreateInput,
  type StudentPasswordResetInput,
  type StudentUpdateInput,
} from "@bac/shared";
import { AdminAuthGuard } from "../auth/guards/admin-auth.guard";
import { CurrentAdminId } from "../auth/decorators/current-admin.decorator";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { StudentsService } from "./students.service";
import type { Student } from "@bac/db";

function toStudentView(student: Student) {
  return {
    id: student.id,
    fullName: student.fullName,
    phoneNumber: student.phoneNumber,
    gmail: student.gmail,
    username: student.username,
    filiere: student.filiere,
    authProvider: student.authProvider,
  };
}

@Controller("api/v1/admin/students")
@UseGuards(AdminAuthGuard)
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Get()
  async list(@Query(new ZodValidationPipe(studentAdminListQuerySchema)) query: StudentAdminListQuery) {
    const result = await this.studentsService.list(query);
    return { ...result, items: result.items.map(toStudentView) };
  }

  @Post()
  @HttpCode(201)
  async create(
    @Body(new ZodValidationPipe(studentCreateSchema)) body: StudentCreateInput,
    @CurrentAdminId() adminId: string,
  ) {
    const student = await this.studentsService.create(body, adminId);
    return toStudentView(student);
  }

  @Patch(":id")
  async update(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(studentUpdateSchema)) body: StudentUpdateInput,
    @CurrentAdminId() adminId: string,
  ) {
    const student = await this.studentsService.update(id, body, adminId);
    return toStudentView(student);
  }

  @Post(":id/password")
  @HttpCode(200)
  async changePassword(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(studentPasswordResetSchema)) body: StudentPasswordResetInput,
    @CurrentAdminId() adminId: string,
  ) {
    await this.studentsService.changePassword(id, body.newPassword, adminId);
    return { ok: true };
  }

  @Delete(":id")
  @HttpCode(204)
  async remove(@Param("id") id: string, @CurrentAdminId() adminId: string) {
    await this.studentsService.delete(id, adminId);
  }
}
