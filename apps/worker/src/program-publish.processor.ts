import { createWriteStream } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { eq, and, ne } from "drizzle-orm";
import type { Job } from "bullmq";
import { auditLog, programFiles, programVersions, type Database, type NewProgramFile } from "@bac/db";
import type { StorageProvider } from "@bac/storage";
import { FILE_LIMITS, programFileStorageKey, programStagingZipKey, type ProgramPublishJobData, type Subject } from "@bac/shared";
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

export function createProgramPublishProcessor(db: Database, storage: StorageProvider) {
  return async function processProgramPublish(job: Job<ProgramPublishJobData>): Promise<void> {
    const { programVersionId, adminId } = job.data;

    const [version] = await db.select().from(programVersions).where(eq(programVersions.id, programVersionId)).limit(1);
    if (!version) {
      console.error(`[worker] program_versions row ${programVersionId} not found, skipping job`);
      return;
    }

    await db.update(programVersions).set({ status: "validating" }).where(eq(programVersions.id, programVersionId));

    const workDir = await mkdtemp(join(tmpdir(), "program-publish-"));
    const tempZipPath = join(workDir, "upload.zip");
    const limits = FILE_LIMITS.programZip;

    try {
      const stagingKey = programStagingZipKey(programVersionId);
      const stagingStream = await storage.getObjectStream(stagingKey);
      await pipeline(stagingStream, createWriteStream(tempZipPath));

      const manifestByPath = new Map<string, ManifestEntry>();
      const totals = { decompressedBytes: 0, maxDecompressedBytes: limits.maxDecompressedBytes };

      // Pré-passe légère (pas de lecture de flux) : détecte un éventuel dossier wrapper unique
      // ajouté par l'outil de zip de l'admin, pour ne pas rejeter une archive par ailleurs valide.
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

      const newFiles: NewProgramFile[] = [];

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

        const storageKey = programFileStorageKey(version.filiere, programVersionId, manifestEntry.subject, manifestEntry.relativePath);
        const stream = await openEntryStream(extractionZip, entry);
        await storage.putObject({ key: storageKey, body: stream, contentType: "application/pdf" });

        newFiles.push({
          programVersionId,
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

      // Écriture objet déjà faite ci-dessus (hors transaction, par conception) : si cette
      // transaction échoue, les objets orphelins sont laissés pour le job de purge différée
      // (non transactionnel) — cf. DATABASE_DESIGN.md §4.1.
      await db.transaction(async (tx) => {
        await tx.insert(programFiles).values(newFiles);
        await tx
          .update(programVersions)
          .set({
            status: "published",
            isActive: true,
            fileCount: newFiles.length,
            totalSizeBytes,
            publishedAt: new Date(),
            publishedByAdminId: adminId,
            failureReason: null,
          })
          .where(eq(programVersions.id, programVersionId));
        await tx
          .update(programVersions)
          .set({ isActive: false })
          .where(and(eq(programVersions.filiere, version.filiere), ne(programVersions.id, programVersionId), eq(programVersions.isActive, true)));
        await tx.insert(auditLog).values({
          actorAdminId: adminId,
          action: "program.publish",
          targetType: "program_version",
          targetId: programVersionId,
          metadata: { filiere: version.filiere, fileCount: newFiles.length, totalSizeBytes },
        });
      });

      await storage.deleteObject(stagingKey).catch(() => undefined);
    } catch (error) {
      const reason = error instanceof Error ? error.message : "Unknown error during ZIP validation/publication";
      console.error(`[worker] program publish ${programVersionId} failed: ${reason}`);
      await db.update(programVersions).set({ status: "failed", failureReason: reason }).where(eq(programVersions.id, programVersionId));
      await storage.deleteObject(programStagingZipKey(programVersionId)).catch(() => undefined);
    } finally {
      await rm(workDir, { recursive: true, force: true }).catch(() => undefined);
    }
  };
}
