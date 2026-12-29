import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Patch,
  PayloadTooLargeException,
  Post,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from "@nestjs/common";
import { FilesInterceptor } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import type { Request } from "express";
import {
  FILE_LIMITS,
  codeProgramCreateSchema,
  codeProgramUpdateSchema,
  programDirectFileMetaSchema,
  type CodeProgramCreateInput,
  type CodeProgramUpdateInput,
  type ProgramDirectFileMetaInput,
} from "@bac/shared";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { AdminAuthGuard } from "../auth/guards/admin-auth.guard";
import { CurrentAdminId } from "../auth/decorators/current-admin.decorator";
import { CodeProgramService } from "./code-program.service";
import { CodeProgramQueueService } from "./code-program-queue.service";

/** Pendant de AdminProgramController (cf. admin-program.controller.ts) pour les programmes débloqués par code. */
@Controller("api/v1/admin/code-programs")
@UseGuards(AdminAuthGuard)
export class AdminCodeProgramController {
  constructor(
    private readonly codeProgramService: CodeProgramService,
    private readonly queue: CodeProgramQueueService,
  ) {}

  @Get()
  async list() {
    return this.codeProgramService.listAll();
  }

  @Post()
  @UsePipes(new ZodValidationPipe(codeProgramCreateSchema))
  async create(@Body() body: CodeProgramCreateInput) {
    return this.codeProgramService.createCodeProgram(body.code, body.label, body.teacherName, body.teacherEmail);
  }

  @Patch(":codeProgramId")
  @UsePipes(new ZodValidationPipe(codeProgramUpdateSchema))
  async update(@Param("codeProgramId") codeProgramId: string, @Body() body: CodeProgramUpdateInput) {
    return this.codeProgramService.updateCodeProgram(codeProgramId, body);
  }

  @Delete(":codeProgramId")
  @HttpCode(204)
  async remove(@Param("codeProgramId") codeProgramId: string) {
    await this.codeProgramService.deleteCodeProgram(codeProgramId);
  }

  @Get(":codeProgramId/status")
  async getStatus(@Param("codeProgramId") codeProgramId: string) {
    return this.codeProgramService.getStatus(codeProgramId);
  }

  @Get(":codeProgramId/redeemers")
  async getRedeemers(@Param("codeProgramId") codeProgramId: string) {
    return this.codeProgramService.listRedeemers(codeProgramId);
  }

  @Get("jobs/:jobId")
  async getJobStatus(@Param("jobId") jobId: string) {
    const version = await this.codeProgramService.getVersionById(jobId);
    if (!version) {
      throw new NotFoundException({ error: { code: "JOB_NOT_FOUND", message: "No such publish job" } });
    }
    return {
      jobId: version.id,
      status: version.status,
      failureReason: version.failureReason,
      fileCount: version.fileCount,
      totalSizeBytes: version.totalSizeBytes,
    };
  }

  @Post(":codeProgramId/upload")
  @HttpCode(202)
  async upload(@Param("codeProgramId") codeProgramId: string, @Req() req: Request, @CurrentAdminId() adminId: string) {
    const declaredLength = Number(req.headers["content-length"]);
    if (!Number.isFinite(declaredLength) || declaredLength <= 0) {
      throw new BadRequestException({ error: { code: "CONTENT_LENGTH_REQUIRED", message: "Content-Length header is required" } });
    }
    if (declaredLength > FILE_LIMITS.programZip.maxCompressedBytes) {
      throw new PayloadTooLargeException({
        error: { code: "ZIP_TOO_LARGE", message: `ZIP exceeds the ${FILE_LIMITS.programZip.maxCompressedBytes} byte limit` },
      });
    }

    const rawFilenameHeader = req.headers["x-original-filename"];
    let originalFilename = "program.zip";
    if (typeof rawFilenameHeader === "string") {
      try {
        originalFilename = decodeURIComponent(rawFilenameHeader);
      } catch {
        originalFilename = rawFilenameHeader;
      }
    }
    const version = await this.codeProgramService.createStagingVersion(codeProgramId, originalFilename);

    try {
      await this.codeProgramService.stageUploadedZip(version, req, FILE_LIMITS.programZip.maxCompressedBytes);
    } catch {
      throw new PayloadTooLargeException({
        error: { code: "ZIP_TOO_LARGE", message: "Upload aborted: ZIP exceeds the size limit or the connection failed" },
      });
    }

    const jobId = await this.queue.enqueuePublish({ codeProgramVersionId: version.id, adminId });
    return { jobId };
  }

  @Post(":codeProgramId/files")
  @HttpCode(201)
  @UseInterceptors(FilesInterceptor("files", 50, { storage: memoryStorage(), limits: { fileSize: FILE_LIMITS.programZip.maxFileBytes } }))
  async addDirectFiles(
    @Param("codeProgramId") codeProgramId: string,
    @Body(new ZodValidationPipe(programDirectFileMetaSchema)) body: ProgramDirectFileMetaInput,
    @UploadedFiles() files: Express.Multer.File[],
    @CurrentAdminId() adminId: string,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException({ error: { code: "NO_FILES", message: "No files provided" } });
    }
    return this.codeProgramService.addDirectFiles(
      codeProgramId,
      body.subject,
      body.folderCategory ?? null,
      files.map((file) => ({ originalName: file.originalname, buffer: file.buffer })),
      adminId,
    );
  }
}
