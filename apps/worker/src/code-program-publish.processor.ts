import { createWriteStream } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { eq, and, ne } from "drizzle-orm";
import type { Job } from "bullmq";
import { auditLog, codeProgramFiles, codeProgramVersions, type Database, type NewCodeProgramFile } from "@bac/db";
import type { StorageProvider } from "@bac/storage";
import { FILE_LIMITS, codeProgramFileStorageKey, codeProgramStagingZipKey, type CodeProgramPublishJobData, type Subject } from "@bac/shared";
import { openZip, openEntryStream, iterateEntries } from "./yauzl-async";
import {
  assertSafeEntryPath,
  detectWrapperRootSegment,
  isDirectoryEntry,
  isSymlinkEntry,
  parseEntryPath,
  stripWrapperRoot,
  validateEntryStream,
} from "./zip-validation";

interface ManifestEntry {
  subject: Subject;
  relativePath: string;
  folderCategory: string | null;
  sizeBytes: number;
}

/** Pendant de createProgramPublishProcessor (cf. program-publish.processor.ts) pour les programmes débloqués par code. */
export function createCodeProgramPublishProcessor(db: Database, storage: StorageProvider) {
  return async function processCodeProgramPublish(job: Job<CodeProgramPublishJobData>): Promise<void> {
    const { codeProgramVersionId, adminId } = job.data;

    const [version] = await db.select().from(codeProgramVersions).where(eq(codeProgramVersions.id, codeProgramVersionId)).limit(1);
    if (!version) {
      console.error(`[worker] code_program_versions row ${codeProgramVersionId} not found, skipping job`);
      return;
    }

    await db.update(codeProgramVersions).set({ status: "validating" }).where(eq(codeProgramVersions.id, codeProgramVersionId));

    const workDir = await mkdtemp(join(tmpdir(), "code-program-publish-"));
    const tempZipPath = join(workDir, "upload.zip");
    const limits = FILE_LIMITS.programZip;

    try {
      const stagingKey = codeProgramStagingZipKey(codeProgramVersionId);
      const stagingStream = await storage.getObjectStream(stagingKey);
      await pipeline(stagingStream, createWriteStream(tempZipPath));

      const manifestByPath = new Map<string, ManifestEntry>();
      const totals = { decompressedBytes: 0, maxDecompressedBytes: limits.maxDecompressedBytes };

      const prefixZip = await openZip(tempZipPath);
      const allSafePaths: string[] = [];
      for await (const entry of iterateEntries(prefixZip)) {
        if (isDirectoryEntry(entry)) {
          continue;
        }
        allSafePaths.push(assertSafeEntryPath(entry.fileName));
      }
      const wrapperRoot = detectWrapperRootSegment(allSafePaths);

      const validationZip = await openZip(tempZipPath);
      for await (const entry of iterateEntries(validationZip)) {
        if (isDirectoryEntry(entry)) {
          continue;
        }
        if (isSymlinkEntry(entry)) {
          throw new Error(`Symlinks are not allowed in Program archives: ${entry.fileName}`);
        }

        const safePath = assertSafeEntryPath(entry.fileName);
        const parsed = parseEntryPath(stripWrapperRoot(safePath, wrapperRoot));

        if (manifestByPath.size + 1 > limits.maxFileCount) {
          throw new Error(`Archive exceeds the ${limits.maxFileCount} file count limit`);
        }

        const stream = await openEntryStream(validationZip, entry);
        const sizeBytes = await validateEntryStream(stream, { maxFileBytes: limits.maxFileBytes }, totals);

        manifestByPath.set(safePath, { subject: parsed.subject, relativePath: parsed.relativePath, folderCategory: parsed.folderCategory, sizeBytes });
      }

      if (manifestByPath.size === 0) {
        throw new Error("Archive contains no valid files under the 5 expected subject folders");
      }

      const newFiles: NewCodeProgramFile[] = [];

      const extractionZip = await openZip(tempZipPath);
      for await (const entry of iterateEntries(extractionZip)) {
        if (isDirectoryEntry(entry)) {
          continue;
        }
        const safePath = assertSafeEntryPath(entry.fileName);
        const manifestEntry = manifestByPath.get(safePath);
        if (!manifestEntry) {
          throw new Error(`Archive changed between validation passes: ${safePath}`);
        }

        const storageKey = codeProgramFileStorageKey(version.codeProgramId, codeProgramVersionId, manifestEntry.subject, manifestEntry.relativePath);
        const stream = await openEntryStream(extractionZip, entry);
        await storage.putObject({ key: storageKey, body: stream, contentType: "application/pdf" });

        newFiles.push({
          codeProgramVersionId,
          subject: manifestEntry.subject,
          relativePath: manifestEntry.relativePath,
          folderCategory: manifestEntry.folderCategory,
          storageKey,
          mimeType: "application/pdf",
          sizeBytes: manifestEntry.sizeBytes,
        });
      }

      if (newFiles.length !== manifestByPath.size) {
        throw new Error("Archive changed between validation passes: file count mismatch");
      }

      const totalSizeBytes = newFiles.reduce((sum, file) => sum + file.sizeBytes, 0);

      await db.transaction(async (tx) => {
        await tx.insert(codeProgramFiles).values(newFiles);
        await tx
          .update(codeProgramVersions)
          .set({
            status: "published",
            isActive: true,
            fileCount: newFiles.length,
            totalSizeBytes,
            publishedAt: new Date(),
            publishedByAdminId: adminId,
            failureReason: null,
          })
          .where(eq(codeProgramVersions.id, codeProgramVersionId));
        await tx
          .update(codeProgramVersions)
          .set({ isActive: false })
          .where(
            and(
              eq(codeProgramVersions.codeProgramId, version.codeProgramId),
              ne(codeProgramVersions.id, codeProgramVersionId),
              eq(codeProgramVersions.isActive, true),
            ),
          );
        await tx.insert(auditLog).values({
          actorAdminId: adminId,
          action: "code_program.publish",
          targetType: "code_program_version",
          targetId: codeProgramVersionId,
          metadata: { codeProgramId: version.codeProgramId, fileCount: newFiles.length, totalSizeBytes },
        });
      });

      await storage.deleteObject(stagingKey).catch(() => undefined);
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Unknown error during ZIP validation/publication";
      console.error(`[worker] code program publish ${codeProgramVersionId} failed: ${reason}`);
      await db.update(codeProgramVersions).set({ status: "failed", failureReason: reason }).where(eq(codeProgramVersions.id, codeProgramVersionId));
      await storage.deleteObject(codeProgramStagingZipKey(codeProgramVersionId)).catch(() => undefined);
    } finally {
      await rm(workDir, { recursive: true, force: true }).catch(() => undefined);
    }
  };
}
