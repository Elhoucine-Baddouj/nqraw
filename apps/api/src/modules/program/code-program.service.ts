import { BadRequestException, Inject, Injectable, NotFoundException, PayloadTooLargeException } from "@nestjs/common";
import { pipeline } from "node:stream/promises";
import { and, desc, eq, max, or, sql } from "drizzle-orm";
import {
  auditLog,
  codePrograms,
  codeProgramFiles,
  codeProgramRedemptions,
  codeProgramVersions,
  students,
  type CodeProgram,
  type CodeProgramFile,
  type CodeProgramVersion,
  type NewCodeProgramFile,
} from "@bac/db";
import { DATABASE_CONNECTION } from "../../database/database.module";
import type { Database } from "@bac/db";
import { STORAGE_PROVIDER, type StorageProvider } from "@bac/storage";
import {
  FILE_LIMITS,
  SUBJECT_LABELS,
  SUBJECTS,
  codeProgramFileStorageKey,
  codeProgramStagingZipKey,
  orderProgramFolderNames,
  type Subject,
} from "@bac/shared";
import { SizeLimitEnforcer } from "./size-limit-stream";
import { isValidPdfBuffer } from "./pdf-buffer-validation";
import type { DirectFileInput } from "./program.service";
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

export interface CodeProgramRedeemer {
  studentId: string;
  fullName: string;
  gmail: string;
  firstRedeemedAt: string;
  lastRedeemedAt: string;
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

      const folders: ProgramCatalogueFolder[] = orderProgramFolderNames([...folderMap.keys()]).map((name) => ({
        name,
        files: folderMap.get(name)!,
      }));

      subjects.push({ subject, label: SUBJECT_LABELS[subject], folders, looseFiles });
    }

    return subjects;
  }

  async getCatalogueByCode(rawCode: string, studentId: string): Promise<CodeProgramCatalogue> {
    const codeProgram = await this.findByCode(rawCode);
    if (!codeProgram) {
      throw new NotFoundException({ error: { code: "CODE_NOT_FOUND", message: "Unknown code" } });
    }
    const version = await this.getActiveVersion(codeProgram.id);
    if (!version) {
      throw new NotFoundException({ error: { code: "CODE_PROGRAM_NOT_PUBLISHED", message: "No published program for this code yet" } });
    }
    await this.recordRedemption(codeProgram.id, studentId);
    const subjects = await this.buildCatalogueSubjects(version.id);
    return {
      code: codeProgram.code,
      label: codeProgram.label,
      versionId: version.id,
      publishedAt: version.publishedAt ? version.publishedAt.toISOString() : null,
      subjects,
    };
  }

  /** Enregistre (ou met à jour) la trace "cet élève a déverrouillé ce code" — pour la liste admin. */
  private async recordRedemption(codeProgramId: string, studentId: string): Promise<void> {
    await this.db
      .insert(codeProgramRedemptions)
      .values({ codeProgramId, studentId })
      .onConflictDoUpdate({
        target: [codeProgramRedemptions.codeProgramId, codeProgramRedemptions.studentId],
        set: { lastRedeemedAt: sql`now()` },
      });
  }

  /** Côté admin : qui (email) a déverrouillé ce code, triés du plus récent au plus ancien. */
  async listRedeemers(codeProgramId: string): Promise<CodeProgramRedeemer[]> {
    const rows = await this.db
      .select({
        studentId: students.id,
        fullName: students.fullName,
        gmail: students.gmail,
        firstRedeemedAt: codeProgramRedemptions.firstRedeemedAt,
        lastRedeemedAt: codeProgramRedemptions.lastRedeemedAt,
      })
      .from(codeProgramRedemptions)
      .innerJoin(students, eq(codeProgramRedemptions.studentId, students.id))
      .where(eq(codeProgramRedemptions.codeProgramId, codeProgramId))
      .orderBy(desc(codeProgramRedemptions.lastRedeemedAt));

    return rows.map((row) => ({
      studentId: row.studentId,
      fullName: row.fullName,
      gmail: row.gmail,
      firstRedeemedAt: row.firstRedeemedAt.toISOString(),
      lastRedeemedAt: row.lastRedeemedAt.toISOString(),
    }));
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

  /**
   * Ajoute un ou plusieurs fichiers directement (sans ZIP) à la version active, qui est créée si
   * elle n'existe pas encore. Un fichier de même matière + même chemin relatif remplace l'existant.
   */
  async addDirectFiles(
    codeProgramId: string,
    subject: Subject,
    folderCategory: string | null,
    files: DirectFileInput[],
    adminId: string,
  ): Promise<{ versionId: string; fileCount: number; totalSizeBytes: number }> {
    if (files.length === 0) {
      throw new BadRequestException({ error: { code: "NO_FILES", message: "No files provided" } });
    }
    for (const file of files) {
      if (file.buffer.byteLength > FILE_LIMITS.programZip.maxFileBytes) {
        throw new PayloadTooLargeException({
          error: { code: "FILE_TOO_LARGE", message: `${file.originalName} exceeds the per-file size limit` },
        });
      }
      if (!isValidPdfBuffer(file.buffer)) {
        throw new BadRequestException({ error: { code: "INVALID_PDF", message: `${file.originalName} is not a valid PDF` } });
      }
    }

    let version = await this.getActiveVersion(codeProgramId);
    if (!version) {
      const versionNumber = await this.nextVersionNumber(codeProgramId);
      const [created] = await this.db
        .insert(codeProgramVersions)
        .values({
          codeProgramId,
          versionNumber,
          status: "published",
          zipOriginalFilename: "(direct file upload)",
          isActive: true,
          publishedAt: new Date(),
          publishedByAdminId: adminId,
        })
        .returning();
      version = created;
    }

    const existingFiles = await this.db
      .select({
        id: codeProgramFiles.id,
        subject: codeProgramFiles.subject,
        relativePath: codeProgramFiles.relativePath,
        storageKey: codeProgramFiles.storageKey,
      })
      .from(codeProgramFiles)
      .where(eq(codeProgramFiles.codeProgramVersionId, version.id));
    const existingByPath = new Map(existingFiles.map((file) => [`${file.subject}|${file.relativePath}`, file]));
    const replacingCount = files.filter((file) => {
      const relativePath = folderCategory ? `${folderCategory}/${file.originalName}` : file.originalName;
      return existingByPath.has(`${subject}|${relativePath}`);
    }).length;
    const netNewCount = files.length - replacingCount;

    if (existingFiles.length + netNewCount > FILE_LIMITS.programZip.maxFileCount) {
      throw new BadRequestException({ error: { code: "TOO_MANY_FILES", message: `This would exceed the ${FILE_LIMITS.programZip.maxFileCount} file limit` } });
    }

    const newFiles: NewCodeProgramFile[] = [];
    const toDelete: { id: string; storageKey: string }[] = [];
    for (const file of files) {
      const relativePath = folderCategory ? `${folderCategory}/${file.originalName}` : file.originalName;
      const storageKey = codeProgramFileStorageKey(codeProgramId, version.id, subject, relativePath);
      const existing = existingByPath.get(`${subject}|${relativePath}`);
      if (existing) {
        toDelete.push({ id: existing.id, storageKey: existing.storageKey });
      }
      await this.storage.putObject({ key: storageKey, body: file.buffer, contentType: "application/pdf" });
      newFiles.push({
        codeProgramVersionId: version.id,
        subject,
        relativePath,
        folderCategory,
        storageKey,
        mimeType: "application/pdf",
        sizeBytes: file.buffer.byteLength,
      });
    }

    await this.db.transaction(async (tx) => {
      if (toDelete.length > 0) {
        await tx.delete(codeProgramFiles).where(
          and(
            eq(codeProgramFiles.codeProgramVersionId, version!.id),
            or(...toDelete.map((entry) => eq(codeProgramFiles.id, entry.id))),
          ),
        );
      }
      await tx.insert(codeProgramFiles).values(newFiles);
      await tx.insert(auditLog).values({
        actorAdminId: adminId,
        action: "code_program.files_added",
        targetType: "code_program_version",
        targetId: version!.id,
        metadata: { codeProgramId, subject, folderCategory, addedCount: newFiles.length },
      });
    });
    await Promise.all(toDelete.map((entry) => this.storage.deleteObject(entry.storageKey).catch(() => undefined)));

    const allFiles = await this.db
      .select({ sizeBytes: codeProgramFiles.sizeBytes })
      .from(codeProgramFiles)
      .where(eq(codeProgramFiles.codeProgramVersionId, version.id));
    const fileCount = allFiles.length;
    const totalSizeBytes = allFiles.reduce((sum, file) => sum + file.sizeBytes, 0);
    await this.db.update(codeProgramVersions).set({ fileCount, totalSizeBytes }).where(eq(codeProgramVersions.id, version.id));

    return { versionId: version.id, fileCount, totalSizeBytes };
  }
}
