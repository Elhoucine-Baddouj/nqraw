import { Body, Controller, Delete, Get, HttpCode, Inject, Param, Post, Query, Res, UploadedFiles, UseGuards, UseInterceptors } from "@nestjs/common";
import { FilesInterceptor } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import type { Response } from "express";
import { FILE_LIMITS, studentSpaceFolderCreateSchema, type StudentSpaceFolderCreateInput } from "@bac/shared";
import { STORAGE_PROVIDER, type StorageProvider } from "@bac/storage";
import { StudentAuthGuard } from "../auth/guards/student-auth.guard";
import { CurrentStudentId } from "../auth/decorators/current-student.decorator";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { StudentSpaceService } from "./student-space.service";

@Controller("api/v1/student-space")
@UseGuards(StudentAuthGuard)
export class StudentSpaceController {
  constructor(
    private readonly studentSpaceService: StudentSpaceService,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
  ) {}

  @Get("folders")
  async listRoot(@CurrentStudentId() studentId: string) {
    return this.studentSpaceService.listContents(studentId, null);
  }

  @Get("folders/:folderId")
  async listFolder(@Param("folderId") folderId: string, @CurrentStudentId() studentId: string) {
    return this.studentSpaceService.listContents(studentId, folderId);
  }

  @Post("folders")
  @HttpCode(201)
  async createFolder(
    @Body(new ZodValidationPipe(studentSpaceFolderCreateSchema)) body: StudentSpaceFolderCreateInput,
    @CurrentStudentId() studentId: string,
  ) {
    const folder = await this.studentSpaceService.createFolder(studentId, body.name, body.parentFolderId ?? null);
    return { folder };
  }

  @Delete("folders/:id")
  @HttpCode(204)
  async deleteFolder(@Param("id") id: string, @CurrentStudentId() studentId: string) {
    await this.studentSpaceService.deleteFolder(studentId, id);
  }

  @Post("upload")
  @HttpCode(201)
  @UseInterceptors(
    FilesInterceptor("files", 20, {
      storage: memoryStorage(),
      limits: { fileSize: FILE_LIMITS.myPdf.maxBytes },
    }),
  )
  async upload(
    @UploadedFiles() files: Express.Multer.File[],
    @Query("folderId") folderId: string | undefined,
    @CurrentStudentId() studentId: string,
  ) {
    const stored = await this.studentSpaceService.storeFiles(
      studentId,
      folderId || null,
      (files ?? []).map((f) => ({ originalName: f.originalname, buffer: f.buffer })),
    );
    return { files: stored };
  }

  @Get("files/:id")
  async getFile(@Param("id") id: string, @CurrentStudentId() studentId: string, @Res() res: Response) {
    const file = await this.studentSpaceService.getOwnedFile(studentId, id);
    const stream = await this.storage.getObjectStream(file.storageKey);

    res.setHeader("Content-Type", file.mimeType);
    res.setHeader("Content-Length", String(file.sizeBytes));
    res.setHeader("Content-Disposition", `inline; filename="${file.filename.replace(/["\\\r\n]/g, "_")}"`);
    res.setHeader("Cache-Control", "private, no-store");
    stream.pipe(res);
  }

  @Delete("files/:id")
  @HttpCode(204)
  async deleteFile(@Param("id") id: string, @CurrentStudentId() studentId: string) {
    await this.studentSpaceService.deleteFile(studentId, id);
  }
}
