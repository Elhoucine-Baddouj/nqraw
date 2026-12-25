import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { pipeline } from "node:stream/promises";
import { and, desc, eq, max } from "drizzle-orm";
import {
  codePrograms,
  codeProgramFiles,
  codeProgramVersions,
  type CodeProgram,
  type CodeProgramFile,
  type CodeProgramVersion,
} from "@bac/db";
import { DATABASE_CONNECTION } from "../../database/database.module";
import type { Database } from "@bac/db";
import { STORAGE_PROVIDER, type StorageProvider } from "@bac/storage";
import { PROGRAM_FOLDER_ORDER, SUBJECT_LABELS, SUBJECTS, codeProgramStagingZipKey, type Subject } from "@bac/shared";
import { SizeLimitEnforcer } from "./size-limit-stream";
import type { ProgramCatalogueFileEntry, ProgramCatalogueFolder, ProgramCatalogueSubject } from "./program.service";

export interface CodeProgramCatalogue {
  code: string;
  label: string;
  versionId: string;
  publishedAt: string | null;
  subjects: ProgramCatalogueSubject[];
}

export interface CodeProgramStatus {
  versionId: string;
  zipOriginalFilename: string;
  fileCount: number;
  totalSizeBytes: number;
  publishedAt: string | null;
  versionNumber: number;
}

export interface CodeProgramSummary {
  id: string;
  code: string;
  label: string;
  teacherName: string | null;
  teacherEmail: string | null;
  createdAt: string;
}

function normalizeCode(raw: string): string {
  return raw.trim().toUpperCase();
}

function fileDisplayName(relativePath: string): string {
  const segments = relativePath.split("/");
  return segments[segments.length - 1] ?? relativePath;
}

/** Pendant de ProgramService (cf. program.service.ts) pour les programmes débloqués par code plutôt que par filière. */
@Injectable()
export class CodeProgramService {
  constructor(
    @Inject(DATABASE_CONNECTION) private readonly db: Database,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
  ) {}

  async findByCode(rawCode: string): Promise<CodeProgram | undefined> {
    const [row] = await this.db.select().from(codePrograms).where(eq(codePrograms.code, normalizeCode(rawCode))).limit(1);
    return row;
  }

  async listAll(): Promise<CodeProgramSummary[]> {
    const rows = await this.db.select().from(codePrograms).orderBy(desc(codePrograms.createdAt));
    return rows.map((row) => this.toSummary(row));
  }

  private toSummary(row: CodeProgram): CodeProgramSummary {
    return {
      id: row.id,
      code: row.code,
      label: row.label,
      teacherName: row.teacherName,
      teacherEmail: row.teacherEmail,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async createCodeProgram(code: string, label: string, teacherName: string, teacherEmail: string): Promise<CodeProgramSummary> {
    const normalized = normalizeCode(code);
    const existing = await this.findByCode(normalized);
    if (existing) {
      throw new NotFoundException({ error: { code: "CODE_ALREADY_EXISTS", message: "This code is already in use" } });
    }
    const [row] = await this.db.insert(codePrograms).values({ code: normalized, label, teacherName, teacherEmail }).returning();
    return this.toSummary(row);
  }

  async updateCodeProgram(
    codeProgramId: string,
    patch: { code?: string; label?: string; teacherName?: string; teacherEmail?: string },
  ): Promise<CodeProgramSummary> {
    const [current] = await this.db.select().from(codePrograms).where(eq(codePrograms.id, codeProgramId)).limit(1);
    if (!current) {
      throw new NotFoundException({ error: { code: "CODE_PROGRAM_NOT_FOUND", message: "No such code program" } });
    }

    const nextValues: Partial<typeof codePrograms.$inferInsert> = {};
    if (patch.code !== undefined) {
      const normalized = normalizeCode(patch.code);
      if (normalized !== current.code) {
        const existing = await this.findByCode(normalized);
        if (existing) {
          throw new NotFoundException({ error: { code: "CODE_ALREADY_EXISTS", message: "This code is already in use" } });
        }
      }
      nextValues.code = normalized;
    }
    if (patch.label !== undefined) nextValues.label = patch.label;
    if (patch.teacherName !== undefined) nextValues.teacherName = patch.teacherName;
    if (patch.teacherEmail !== undefined) nextValues.teacherEmail = patch.teacherEmail;

    if (Object.keys(nextValues).length === 0) {
      return this.toSummary(current);
    }

    const [row] = await this.db.update(codePrograms).set(nextValues).where(eq(codePrograms.id, codeProgramId)).returning();
    return this.toSummary(row);
  }

  async deleteCodeProgram(codeProgramId: string): Promise<void> {
    const [current] = await this.db.select().from(codePrograms).where(eq(codePrograms.id, codeProgramId)).limit(1);
    if (!current) {
      throw new NotFoundException({ error: { code: "CODE_PROGRAM_NOT_FOUND", message: "No such code program" } });
    }

    const files = await this.db
      .select({ storageKey: codeProgramFiles.storageKey })
      .from(codeProgramFiles)
      .innerJoin(codeProgramVersions, eq(codeProgramFiles.codeProgramVersionId, codeProgramVersions.id))
      .where(eq(codeProgramVersions.codeProgramId, codeProgramId));

    await this.db.delete(codePrograms).where(eq(codePrograms.id, codeProgramId));

    await Promise.all(files.map((file) => this.storage.deleteObject(file.storageKey).catch(() => undefined)));
  }

  async getActiveVersion(codeProgramId: string): Promise<CodeProgramVersion | undefined> {
    const [version] = await this.db
      .select()
      .from(codeProgramVersions)
      .where(and(eq(codeProgramVersions.codeProgramId, codeProgramId), eq(codeProgramVersions.isActive, true)))
      .limit(1);
    return version;
  }

  async getStatus(codeProgramId: string): Promise<CodeProgramStatus | null> {
    const version = await this.getActiveVersion(codeProgramId);
    if (!version) {
      return null;
    }
    return {
      versionId: version.id,
      zipOriginalFilename: version.zipOriginalFilename,
      fileCount: version.fileCount,
      totalSizeBytes: version.totalSizeBytes,
      publishedAt: version.publishedAt ? version.publishedAt.toISOString() : null,
      versionNumber: version.versionNumber,
    };
  }

  private async buildCatalogueSubjects(versionId: string): Promise<ProgramCatalogueSubject[]> {
    const files = await this.db.select().from(codeProgramFiles).where(eq(codeProgramFiles.codeProgramVersionId, versionId));

    const bySubject = new Map<Subject, typeof files>();
    for (const file of files) {
      const list = bySubject.get(file.subject) ?? [];
      list.push(file);
      bySubject.set(file.subject, list);
    }

    const subjects: ProgramCatalogueSubject[] = [];
    for (const subject of SUBJECTS) {
      const subjectFiles = bySubject.get(subject);
      if (!subjectFiles || subjectFiles.length === 0) {
        continue;
      }

      const folderMap = new Map<string, ProgramCatalogueFileEntry[]>();
      const looseFiles: ProgramCatalogueFileEntry[] = [];
      for (const file of subjectFiles) {
        const entry: ProgramCatalogueFileEntry = { id: file.id, name: fileDisplayName(file.relativePath), sizeBytes: file.sizeBytes };
        if (file.folderCategory) {
          const list = folderMap.get(file.folderCategory) ?? [];
          list.push(entry);
          folderMap.set(file.folderCategory, list);
        } else {
          looseFiles.push(entry);
        }
      }

      const folders: ProgramCatalogueFolder[] = PROGRAM_FOLDER_ORDER.filter((name) => folderMap.has(name)).map((name) => ({
        name,
        files: folderMap.get(name)!,
      }));

      subjects.push({ subject, label: SUBJECT_LABELS[subject], folders, looseFiles });
    }

    return subjects;
  }

  async getCatalogueByCode(rawCode: string): Promise<CodeProgramCatalogue> {
    const codeProgram = await this.findByCode(rawCode);
    if (!codeProgram) {
      throw new NotFoundException({ error: { code: "CODE_NOT_FOUND", message: "Unknown code" } });
    }
    const version = await this.getActiveVersion(codeProgram.id);
    if (!version) {
      throw new NotFoundException({ error: { code: "CODE_PROGRAM_NOT_PUBLISHED", message: "No published program for this code yet" } });
    }
    const subjects = await this.buildCatalogueSubjects(version.id);
    return {
      code: codeProgram.code,
      label: codeProgram.label,
      versionId: version.id,
      publishedAt: version.publishedAt ? version.publishedAt.toISOString() : null,
      subjects,
    };
  }

  async getActiveFileByCode(rawCode: string, fileId: string): Promise<CodeProgramFile> {
    const codeProgram = await this.findByCode(rawCode);
    if (!codeProgram) {
      throw new NotFoundException({ error: { code: "CODE_NOT_FOUND", message: "Unknown code" } });
    }
    const version = await this.getActiveVersion(codeProgram.id);
    if (!version) {
      throw new NotFoundException({ error: { code: "CODE_PROGRAM_NOT_PUBLISHED", message: "No published program for this code yet" } });
    }

    const [file] = await this.db
      .select()
      .from(codeProgramFiles)
      .where(and(eq(codeProgramFiles.id, fileId), eq(codeProgramFiles.codeProgramVersionId, version.id)))
      .limit(1);

    if (!file) {
      throw new NotFoundException({ error: { code: "PROGRAM_FILE_NOT_FOUND", message: "File not found in the active program version" } });
    }

    return file;
  }

  async nextVersionNumber(codeProgramId: string): Promise<number> {
    const [row] = await this.db
      .select({ maxVersion: max(codeProgramVersions.versionNumber) })
      .from(codeProgramVersions)
      .where(eq(codeProgramVersions.codeProgramId, codeProgramId));
    return (row?.maxVersion ?? 0) + 1;
  }

  async createStagingVersion(codeProgramId: string, zipOriginalFilename: string): Promise<CodeProgramVersion> {
    const versionNumber = await this.nextVersionNumber(codeProgramId);
    const [version] = await this.db
      .insert(codeProgramVersions)
      .values({ codeProgramId, versionNumber, status: "staging", zipOriginalFilename })
      .returning();
    return version;
  }

  async getVersionById(versionId: string): Promise<CodeProgramVersion | undefined> {
    const [version] = await this.db.select().from(codeProgramVersions).where(eq(codeProgramVersions.id, versionId)).limit(1);
    return version;
  }

  async markVersionFailed(versionId: string, reason: string): Promise<void> {
    await this.db.update(codeProgramVersions).set({ status: "failed", failureReason: reason }).where(eq(codeProgramVersions.id, versionId));
  }

  async stageUploadedZip(version: CodeProgramVersion, bodyStream: NodeJS.ReadableStream, maxCompressedBytes: number): Promise<void> {
    const key = codeProgramStagingZipKey(version.id);
    const enforcer = new SizeLimitEnforcer(maxCompressedBytes);

    try {
      await Promise.all([
        pipeline(bodyStream, enforcer),
        this.storage.putObject({ key, body: enforcer, contentType: "application/zip" }),
      ]);
    } catch (error) {
      await this.storage.deleteObject(key).catch(() => undefined);
      await this.markVersionFailed(version.id, error instanceof Error ? error.message : "Upload stream failed");
      throw error;
    }
  }
}
