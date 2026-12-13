import { BadRequestException, Controller, ForbiddenException, Get, Inject, Param, Res, UseGuards } from "@nestjs/common";
import type { Response } from "express";
import { FILIERES, type Filiere } from "@bac/shared";
import { STORAGE_PROVIDER, type StorageProvider } from "@bac/storage";
import { StudentAuthGuard } from "../auth/guards/student-auth.guard";
import { CurrentStudentId } from "../auth/decorators/current-student.decorator";
import { AuthService } from "../auth/auth.service";
import { ProgramService } from "./program.service";

function parseFiliere(raw: string): Filiere {
  if (!(FILIERES as readonly string[]).includes(raw)) {
    throw new BadRequestException({ error: { code: "INVALID_FILIERE", message: "Unknown filière" } });
  }
  return raw as Filiere;
}

@Controller("api/v1/program")
@UseGuards(StudentAuthGuard)
export class ProgramController {
  constructor(
    private readonly programService: ProgramService,
    private readonly authService: AuthService,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
  ) {}

  /** Un élève ne consulte que le Program de sa propre filière (jamais une filière arbitraire passée en URL). */
  private async assertOwnFiliere(studentId: string, requestedFiliere: Filiere): Promise<void> {
    const student = await this.authService.getStudentById(studentId);
    if (!student || student.filiere !== requestedFiliere) {
      throw new ForbiddenException({ error: { code: "FILIERE_MISMATCH", message: "This program belongs to a different filière" } });
    }
  }

  @Get(":filiere")
  async getCatalogue(@Param("filiere") filiereParam: string, @CurrentStudentId() studentId: string) {
    const filiere = parseFiliere(filiereParam);
    await this.assertOwnFiliere(studentId, filiere);
    return this.programService.getCatalogue(filiere);
  }

  @Get(":filiere/files/:fileId")
  async getFile(
    @Param("filiere") filiereParam: string,
    @Param("fileId") fileId: string,
    @CurrentStudentId() studentId: string,
    @Res() res: Response,
  ) {
    const filiere = parseFiliere(filiereParam);
    await this.assertOwnFiliere(studentId, filiere);
    const file = await this.programService.getActiveFile(filiere, fileId);
    const stream = await this.storage.getObjectStream(file.storageKey);

    res.setHeader("Content-Type", file.mimeType);
    res.setHeader("Content-Length", String(file.sizeBytes));
    res.setHeader("Content-Disposition", "inline");
    res.setHeader("Cache-Control", "private, max-age=3600");
    stream.pipe(res);
  }
}
