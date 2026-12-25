import { BadRequestException, Inject, Injectable, NotFoundException, PayloadTooLargeException } from "@nestjs/common";
import { pipeline } from "node:stream/promises";
import { and, desc, eq, max, or } from "drizzle-orm";
import { auditLog, programFiles, programVersions, type NewProgramFile, type ProgramFile, type ProgramVersion } from "@bac/db";
import { DATABASE_CONNECTION } from "../../database/database.module";
import type { Database } from "@bac/db";
import { STORAGE_PROVIDER, type StorageProvider } from "@bac/storage";
import {
  FILE_LIMITS,
  PROGRAM_FOLDER_ORDER,
  SUBJECT_LABELS,
  SUBJECTS,
  programFileStorageKey,
  programStagingZipKey,
  type Filiere,
  type Subject,
} from "@bac/shared";
import { SizeLimitEnforcer } from "./size-limit-stream";
import { isValidPdfBuffer } from "./pdf-buffer-validation";

export interface DirectFileInput {
  originalName: string;
  buffer: Buffer;
}

export interface ProgramCatalogueFileEntry {
  id: string;
  name: string;
  sizeBytes: number;
}

export interface ProgramCatalogueFolder {
  name: string;
  files: ProgramCatalogueFileEntry[];
}

export interface ProgramCatalogueSubject {
  subject: Subject;
  label: string;
  folders: ProgramCatalogueFolder[];
  looseFiles: ProgramCatalogueFileEntry[];
}

export interface ProgramCatalogue {
  filiere: Filiere;
  versionId: string;
  publishedAt: string | null;
  subjects: ProgramCatalogueSubject[];
}

export interface ProgramStatus {
  versionId: string;
  zipOriginalFilename: string;
  fileCount: number;
  totalSizeBytes: number;
  publishedAt: string | null;
  versionNumber: number;
}

function fileDisplayName(relativePath: string): string {
  const segments = relativePath.split("/");
  return segments[segments.length - 1] ?? relativePath;
}

@Injectable()
export class ProgramService {
  constructor(
    @Inject(DATABASE_CONNECTION) private readonly db: Database,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
  ) {}

  async getActiveVersion(filiere: Filiere): Promise<ProgramVersion | undefined> {
    const [version] = await this.db
      .select()
      .from(programVersions)
      .where(and(eq(programVersions.filiere, filiere), eq(programVersions.isActive, true)))
      .limit(1);
    return version;
  }

  async getStatus(filiere: Filiere): Promise<ProgramStatus | null> {
    const version = await this.getActiveVersion(filiere);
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

  async getCatalogue(filiere: Filiere): Promise<ProgramCatalogue> {
    const version = await this.getActiveVersion(filiere);
    if (!version) {
      throw new NotFoundException({ error: { code: "PROGRAM_NOT_PUBLISHED", message: "No published program for this filière yet" } });
    }

    const files = await this.db.select().from(programFiles).where(eq(programFiles.programVersionId, version.id));

    const bySubject = new Map<Subject, ProgramFile[]>();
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

    return {
      filiere,
      versionId: version.id,
      publishedAt: version.publishedAt ? version.publishedAt.toISOString() : null,
      subjects,
    };
  }

  async getActiveFile(filiere: Filiere, fileId: string): Promise<ProgramFile> {
    const version = await this.getActiveVersion(filiere);
    if (!version) {
      throw new NotFoundException({ error: { code: "PROGRAM_NOT_PUBLISHED", message: "No published program for this filière yet" } });
    }

    const [file] = await this.db
      .select()
      .from(programFiles)
      .where(and(eq(programFiles.id, fileId), eq(programFiles.programVersionId, version.id)))
      .limit(1);

    if (!file) {
      throw new NotFoundException({ error: { code: "PROGRAM_FILE_NOT_FOUND", message: "File not found in the active program version" } });
    }

    return file;
  }

  async nextVersionNumber(filiere: Filiere): Promise<number> {
    const [row] = await this.db
      .select({ maxVersion: max(programVersions.versionNumber) })
      .from(programVersions)
      .where(eq(programVersions.filiere, filiere));
    return (row?.maxVersion ?? 0) + 1;
  }

  async createStagingVersion(filiere: Filiere, zipOriginalFilename: string): Promise<ProgramVersion> {
    const versionNumber = await this.nextVersionNumber(filiere);
    const [version] = await this.db
      .insert(programVersions)
      .values({ filiere, versionNumber, status: "staging", zipOriginalFilename })
      .returning();
    return version;
  }

  async getVersionById(versionId: string): Promise<ProgramVersion | undefined> {
    const [version] = await this.db.select().from(programVersions).where(eq(programVersions.id, versionId)).limit(1);
    return version;
  }

  async getVersionHistory(filiere: Filiere): Promise<ProgramVersion[]> {
    return this.db.select().from(programVersions).where(eq(programVersions.filiere, filiere)).orderBy(desc(programVersions.versionNumber));
  }

  async markVersionFailed(versionId: string, reason: string): Promise<void> {
    await this.db.update(programVersions).set({ status: "failed", failureReason: reason }).where(eq(programVersions.id, versionId));
  }

  /**
   * Écrit le ZIP brut en staging (flux, jamais chargé entièrement en mémoire), en coupant dès que
   * `maxCompressedBytes` est dépassé — avant même la fin de la lecture (SECURITY_ARCHITECTURE.md §5).
   * En cas de dépassement, le staging partiel est supprimé et la version est marquée `failed`.
   */
  async stageUploadedZip(
    version: ProgramVersion,
    bodyStream: NodeJS.ReadableStream,
    maxCompressedBytes: number,
  ): Promise<void> {
    const key = programStagingZipKey(version.id);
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

  /** Supprime le contenu publié (version active + fichiers, en base et en stockage) sans affecter l'historique. */
  async deleteActiveVersion(filiere: Filiere, adminId: string): Promise<void> {
    const version = await this.getActiveVersion(filiere);
    if (!version) {
      throw new NotFoundException({ error: { code: "PROGRAM_NOT_PUBLISHED", message: "No published program for this filière" } });
    }
    const files = await this.db.select({ storageKey: programFiles.storageKey }).from(programFiles).where(eq(programFiles.programVersionId, version.id));

    await this.db.transaction(async (tx) => {
      await tx.delete(programVersions).where(eq(programVersions.id, version.id));
      await tx.insert(auditLog).values({
        actorAdminId: adminId,
        action: "program.delete",
        targetType: "program_version",
        targetId: version.id,
        metadata: { filiere, fileCount: files.length },
      });
    });

    await Promise.all(files.map((file) => this.storage.deleteObject(file.storageKey).catch(() => undefined)));
  }

  /**
   * Ajoute un ou plusieurs fichiers directement (sans ZIP) à la version active, qui est créée si
   * elle n'existe pas encore. Un fichier de même matière + même chemin relatif remplace l'existant.
   */
  async addDirectFiles(
    filiere: Filiere,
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

    let version = await this.getActiveVersion(filiere);
    if (!version) {
      const versionNumber = await this.nextVersionNumber(filiere);
      const [created] = await this.db
        .insert(programVersions)
        .values({
          filiere,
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
      .select({ id: programFiles.id, subject: programFiles.subject, relativePath: programFiles.relativePath, storageKey: programFiles.storageKey })
      .from(programFiles)
      .where(eq(programFiles.programVersionId, version.id));
    const existingByPath = new Map(existingFiles.map((file) => [`${file.subject}|${file.relativePath}`, file]));
    const replacingCount = files.filter((file) => {
      const relativePath = folderCategory ? `${folderCategory}/${file.originalName}` : file.originalName;
      return existingByPath.has(`${subject}|${relativePath}`);
    }).length;
    const netNewCount = files.length - replacingCount;

    if (existingFiles.length + netNewCount > FILE_LIMITS.programZip.maxFileCount) {
      throw new BadRequestException({ error: { code: "TOO_MANY_FILES", message: `This would exceed the ${FILE_LIMITS.programZip.maxFileCount} file limit` } });
    }

    const newFiles: NewProgramFile[] = [];
    const toDelete: { id: string; storageKey: string }[] = [];
    for (const file of files) {
      const relativePath = folderCategory ? `${folderCategory}/${file.originalName}` : file.originalName;
      const storageKey = programFileStorageKey(filiere, version.id, subject, relativePath);
      const existing = existingByPath.get(`${subject}|${relativePath}`);
      if (existing) {
        toDelete.push({ id: existing.id, storageKey: existing.storageKey });
      }
      await this.storage.putObject({ key: storageKey, body: file.buffer, contentType: "application/pdf" });
      newFiles.push({
        programVersionId: version.id,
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
        await tx.delete(programFiles).where(
          and(
            eq(programFiles.programVersionId, version!.id),
            or(...toDelete.map((entry) => eq(programFiles.id, entry.id))),
          ),
        );
      }
      await tx.insert(programFiles).values(newFiles);
      await tx.insert(auditLog).values({
        actorAdminId: adminId,
        action: "program.files_added",
        targetType: "program_version",
        targetId: version!.id,
        metadata: { filiere, subject, folderCategory, addedCount: newFiles.length },
      });
    });
    await Promise.all(toDelete.map((entry) => this.storage.deleteObject(entry.storageKey).catch(() => undefined)));

    const allFiles = await this.db.select({ sizeBytes: programFiles.sizeBytes }).from(programFiles).where(eq(programFiles.programVersionId, version.id));
    const fileCount = allFiles.length;
    const totalSizeBytes = allFiles.reduce((sum, file) => sum + file.sizeBytes, 0);
    await this.db.update(programVersions).set({ fileCount, totalSizeBytes }).where(eq(programVersions.id, version.id));

    return { versionId: version.id, fileCount, totalSizeBytes };
  }
}
