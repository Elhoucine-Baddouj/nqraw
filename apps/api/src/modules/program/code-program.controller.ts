import { Controller, Get, Inject, Param, Res, UseGuards } from "@nestjs/common";
import type { Response } from "express";
import { STORAGE_PROVIDER, type StorageProvider } from "@bac/storage";
import { StudentAuthGuard } from "../auth/guards/student-auth.guard";
import { CurrentStudentId } from "../auth/decorators/current-student.decorator";
import { CodeProgramService } from "./code-program.service";

/** Côté élève : saisir un code révèle le programme associé, sans restriction de filière (cf. ProgramController). */
@Controller("api/v1/code-programs")
@UseGuards(StudentAuthGuard)
export class CodeProgramController {
  constructor(
    private readonly codeProgramService: CodeProgramService,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
  ) {}

  @Get(":code")
  async getCatalogue(@Param("code") code: string, @CurrentStudentId() studentId: string) {
    return this.codeProgramService.getCatalogueByCode(code, studentId);
  }

  @Get(":code/files/:fileId")
  async getFile(@Param("code") code: string, @Param("fileId") fileId: string, @Res() res: Response) {
    const file = await this.codeProgramService.getActiveFileByCode(code, fileId);
    const stream = await this.storage.getObjectStream(file.storageKey);

    res.setHeader("Content-Type", file.mimeType);
    res.setHeader("Content-Length", String(file.sizeBytes));
    res.setHeader("Content-Disposition", "inline");
    res.setHeader("Cache-Control", "private, max-age=3600");
    stream.pipe(res);
  }
}
