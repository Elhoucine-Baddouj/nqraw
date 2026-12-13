import {
  BadRequestException,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  PayloadTooLargeException,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { FILIERES, FILE_LIMITS, type Filiere } from "@bac/shared";
import { AdminAuthGuard } from "../auth/guards/admin-auth.guard";
import { CurrentAdminId } from "../auth/decorators/current-admin.decorator";
import { ProgramService } from "./program.service";
import { ProgramQueueService } from "./program-queue.service";

function parseFiliere(raw: string): Filiere {
  if (!(FILIERES as readonly string[]).includes(raw)) {
    throw new BadRequestException({ error: { code: "INVALID_FILIERE", message: "Unknown filière" } });
  }
  return raw as Filiere;
}

@Controller("api/v1/admin/program")
@UseGuards(AdminAuthGuard)
export class AdminProgramController {
  constructor(
    private readonly programService: ProgramService,
    private readonly queue: ProgramQueueService,
  ) {}

  @Get(":filiere/status")
  async getStatus(@Param("filiere") filiereParam: string) {
    const filiere = parseFiliere(filiereParam);
    return this.programService.getStatus(filiere);
  }

  @Get("jobs/:jobId")
  async getJobStatus(@Param("jobId") jobId: string) {
    const version = await this.programService.getVersionById(jobId);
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

  @Post(":filiere/upload")
  @HttpCode(202)
  async upload(@Param("filiere") filiereParam: string, @Req() req: Request, @CurrentAdminId() adminId: string) {
    const filiere = parseFiliere(filiereParam);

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
    const version = await this.programService.createStagingVersion(filiere, originalFilename);

    try {
      await this.programService.stageUploadedZip(version, req, FILE_LIMITS.programZip.maxCompressedBytes);
    } catch {
      throw new PayloadTooLargeException({
        error: { code: "ZIP_TOO_LARGE", message: "Upload aborted: ZIP exceeds the size limit or the connection failed" },
      });
    }

    const jobId = await this.queue.enqueuePublish({ programVersionId: version.id, adminId });
    return { jobId };
  }
}
