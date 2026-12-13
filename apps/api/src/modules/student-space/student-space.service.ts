import { randomUUID } from "node:crypto";
import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException, PayloadTooLargeException, UnsupportedMediaTypeException } from "@nestjs/common";
import { and, eq, isNull } from "drizzle-orm";
import { DATABASE_CONNECTION } from "../../database/database.module";
import {
  studentSpaceFiles,
  studentSpaceFolders,
  type Database,
  type StudentSpaceFile,
  type StudentSpaceFolder,
} from "@bac/db";
import { STORAGE_PROVIDER, type StorageProvider } from "@bac/storage";
import { ACCEPTED_IMAGE_MIME_TYPES, ACCEPTED_PDF_MIME_TYPE, FILE_LIMITS, studentSpaceFileStorageKey } from "@bac/shared";
import { MIME_TO_EXTENSION, sniffMimeType } from "../../common/mime/mime-sniff";

const LIMITS = FILE_LIMITS.studentSpace;

export interface UploadCandidate {
  originalName: string;
  buffer: Buffer;
}

@Injectable()
export class StudentSpaceService {
  constructor(
    @Inject(DATABASE_CONNECTION) private readonly db: Database,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
  ) {}

  private async getOwnedFolder(studentId: string, folderId: string): Promise<StudentSpaceFolder> {
    const [folder] = await this.db
      .select()
      .from(studentSpaceFolders)
      .where(and(eq(studentSpaceFolders.id, folderId), eq(studentSpaceFolders.studentId, studentId)))
      .limit(1);
    if (!folder) {
      throw new NotFoundException({ error: { code: "FOLDER_NOT_FOUND", message: "Folder not found" } });
    }
    return folder;
  }

  private async breadcrumbsFor(studentId: string, folderId: string | null): Promise<Array<{ id: string; name: string }>> {
    const chain: Array<{ id: string; name: string }> = [];
    let cursor = folderId;
    const seen = new Set<string>();
    while (cursor && !seen.has(cursor) && chain.length < LIMITS.maxFolderDepth + 1) {
      seen.add(cursor);
      const folder = await this.getOwnedFolder(studentId, cursor);
      chain.push({ id: folder.id, name: folder.name });
      cursor = folder.parentFolderId;
    }
    return chain.reverse();
  }

  async listContents(studentId: string, folderId: string | null) {
    if (folderId) {
      await this.getOwnedFolder(studentId, folderId);
    }

    const folderCondition = folderId === null ? isNull(studentSpaceFolders.parentFolderId) : eq(studentSpaceFolders.parentFolderId, folderId);
    const fileCondition = folderId === null ? isNull(studentSpaceFiles.folderId) : eq(studentSpaceFiles.folderId, folderId);

    const [folders, files] = await Promise.all([
      this.db
        .select()
        .from(studentSpaceFolders)
        .where(and(eq(studentSpaceFolders.studentId, studentId), folderCondition))
        .orderBy(studentSpaceFolders.name),
      this.db
        .select()
        .from(studentSpaceFiles)
        .where(and(eq(studentSpaceFiles.studentId, studentId), fileCondition))
        .orderBy(studentSpaceFiles.filename),
    ]);

    return { folders, files, breadcrumbs: await this.breadcrumbsFor(studentId, folderId) };
  }

  async createFolder(studentId: string, name: string, parentFolderId: string | null): Promise<StudentSpaceFolder> {
    const cleanName = name.trim();

    let depth = 0;
    if (parentFolderId) {
      let cursor: string | null = parentFolderId;
      while (cursor) {
        depth += 1;
        if (depth > LIMITS.maxFolderDepth) {
          throw new BadRequestException({
            error: { code: "FOLDER_TOO_DEEP", message: `Folders can be nested up to ${LIMITS.maxFolderDepth} levels deep` },
          });
        }
        const folder = await this.getOwnedFolder(studentId, cursor);
        cursor = folder.parentFolderId;
      }
    }

    const siblings = await this.db
      .select({ id: studentSpaceFolders.id, name: studentSpaceFolders.name })
      .from(studentSpaceFolders)
      .where(
        and(
          eq(studentSpaceFolders.studentId, studentId),
          parentFolderId ? eq(studentSpaceFolders.parentFolderId, parentFolderId) : isNull(studentSpaceFolders.parentFolderId),
        ),
      );
    if (siblings.length >= LIMITS.maxFolderCount) {
      throw new ConflictException({
        error: { code: "FOLDER_LIMIT_REACHED", message: `You can create up to ${LIMITS.maxFolderCount} folders` },
      });
    }
    if (siblings.some((s) => s.name.toLocaleLowerCase() === cleanName.toLocaleLowerCase())) {
      throw new ConflictException({ error: { code: "FOLDER_NAME_TAKEN", message: "A folder with that name already exists here" } });
    }

    const [folder] = await this.db
      .insert(studentSpaceFolders)
      .values({ studentId, parentFolderId, name: cleanName })
      .returning();
    return folder;
  }

  async deleteFolder(studentId: string, folderId: string): Promise<void> {
    await this.getOwnedFolder(studentId, folderId);
    await this.db.delete(studentSpaceFolders).where(eq(studentSpaceFolders.id, folderId));
  }

  async storeFiles(studentId: string, folderId: string | null, candidates: UploadCandidate[]): Promise<StudentSpaceFile[]> {
    if (folderId) {
      await this.getOwnedFolder(studentId, folderId);
    }

    const existing = await this.db
      .select({ sizeBytes: studentSpaceFiles.sizeBytes })
      .from(studentSpaceFiles)
      .where(eq(studentSpaceFiles.studentId, studentId));
    let storedBytes = existing.reduce((total, file) => total + file.sizeBytes, 0);
    let storedCount = existing.length;

    const stored: StudentSpaceFile[] = [];
    for (const candidate of candidates) {
      const mimeType = sniffMimeType(candidate.buffer);
      if (!mimeType || !([...ACCEPTED_IMAGE_MIME_TYPES, ACCEPTED_PDF_MIME_TYPE] as string[]).includes(mimeType)) {
        throw new UnsupportedMediaTypeException({
          error: { code: "UNSUPPORTED_FILE_TYPE", message: `${candidate.originalName}: upload a PDF or a supported image file` },
        });
      }
      const limit = mimeType === ACCEPTED_PDF_MIME_TYPE ? FILE_LIMITS.myPdf.maxBytes : FILE_LIMITS.myImage.maxBytes;
      if (candidate.buffer.length > limit) {
        throw new PayloadTooLargeException({
          error: { code: "FILE_TOO_LARGE", message: `${candidate.originalName} exceeds the ${Math.floor(limit / 1024 / 1024)} MB limit` },
        });
      }
      if (storedCount + 1 > LIMITS.maxFileCount) {
        throw new ConflictException({ error: { code: "FILE_LIMIT_REACHED", message: `You can store up to ${LIMITS.maxFileCount} files` } });
      }
      if (storedBytes + candidate.buffer.length > LIMITS.maxTotalStorageBytes) {
        throw new ConflictException({
          error: { code: "STORAGE_LIMIT_REACHED", message: `This upload would exceed your ${Math.floor(LIMITS.maxTotalStorageBytes / 1024 / 1024)} MB My Space storage limit` },
        });
      }

      const extension = MIME_TO_EXTENSION[mimeType];
      const id = randomUUID();
      const storageKey = studentSpaceFileStorageKey(studentId, id, extension);
      await this.storage.putObject({ key: storageKey, body: candidate.buffer, contentType: mimeType });
      const [file] = await this.db
        .insert(studentSpaceFiles)
        .values({
          id,
          studentId,
          folderId,
          filename: candidate.originalName.slice(0, 255),
          mimeType,
          sizeBytes: candidate.buffer.length,
          storageKey,
        })
        .returning();

      stored.push(file);
      storedBytes += candidate.buffer.length;
      storedCount += 1;
    }

    return stored;
  }

  async getOwnedFile(studentId: string, fileId: string): Promise<StudentSpaceFile> {
    const [file] = await this.db
      .select()
      .from(studentSpaceFiles)
      .where(and(eq(studentSpaceFiles.id, fileId), eq(studentSpaceFiles.studentId, studentId)))
      .limit(1);
    if (!file) {
      throw new NotFoundException({ error: { code: "FILE_NOT_FOUND", message: "File not found" } });
    }
    return file;
  }

  async deleteFile(studentId: string, fileId: string): Promise<void> {
    const file = await this.getOwnedFile(studentId, fileId);
    await this.db.delete(studentSpaceFiles).where(eq(studentSpaceFiles.id, fileId));
    await this.storage.deleteObject(file.storageKey);
  }
}
