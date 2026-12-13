import crypto from "node:crypto";
import path from "node:path";
import { lookup as lookupMimeType } from "mime-types";
import {
  MAX_PROGRAM_ZIP_BYTES,
  type ProgramCategory,
} from "../shared/program";
import { replaceProgramCategory } from "./db";
import { extractProgramArchive } from "./programArchive";
import { storagePut, storageRead } from "./storage";

export function safeStoragePath(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("\\", "/")
    .split("/")
    .filter(Boolean)
    .map(segment => {
      const ascii = segment
        .replace(/[^A-Za-z0-9._-]/g, "_")
        .replace(/_+/g, "_")
        .replace(/^[_\.]+|[_\.]+$/g, "")
        .slice(0, 120);
      return ascii || "file";
    })
    .join("/");
}

async function mapWithConcurrency<T, R>(
  values: T[],
  concurrency: number,
  mapper: (value: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(values.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(concurrency, values.length) }, async () => {
    while (cursor < values.length) {
      const index = cursor++;
      results[index] = await mapper(values[index], index);
    }
  });
  await Promise.all(workers);
  return results;
}

export async function processProgramArchive(input: {
  category: ProgramCategory;
  fileName: string;
  archive: Buffer;
  updatedBy: number;
}) {
  if (!input.fileName.toLowerCase().endsWith(".zip")) {
    throw new Error("Please upload a .zip file.");
  }

  const archive = input.archive;
  if (!archive.length) throw new Error("The uploaded ZIP is empty.");
  if (archive.length > MAX_PROGRAM_ZIP_BYTES) {
    throw new Error(`The ZIP exceeds the ${MAX_PROGRAM_ZIP_BYTES / 1024 / 1024} MB limit.`);
  }
  const signature = archive.subarray(0, 4).toString("hex");
  if (!["504b0304", "504b0506", "504b0708"].includes(signature)) {
    throw new Error("The selected file is not a valid ZIP archive.");
  }

  const extractedFiles = await extractProgramArchive(archive);
  const version = crypto.randomUUID();
  const updatedAtMs = Date.now();

  const storedFiles = await mapWithConcurrency(extractedFiles, 4, async (file, sortOrder) => {
    const storedPath = safeStoragePath(file.relativePath);
    const objectPath = `program/${input.category}/${version}/${file.subject}/${storedPath}`;
    const mimeType = lookupMimeType(file.name) || "application/octet-stream";
    const stored = await storagePut(objectPath, file.data, mimeType);
    return {
      subject: file.subject,
      name: file.name,
      relativePath: file.relativePath,
      storageKey: stored.key,
      url: stored.url,
      mimeType,
      size: file.size,
      sortOrder,
    };
  });

  const totals = await replaceProgramCategory({
    category: input.category,
    version,
    zipName: path.basename(input.fileName),
    updatedBy: input.updatedBy,
    updatedAtMs,
    files: storedFiles,
  });

  return {
    success: true as const,
    category: input.category,
    version,
    zipName: path.basename(input.fileName),
    updatedAtMs,
    ...totals,
  };
}

export async function uploadProgramArchive(input: {
  category: ProgramCategory;
  fileName: string;
  archiveKey: string;
  updatedBy: number;
}) {
  return processProgramArchive({
    category: input.category,
    fileName: input.fileName,
    archive: await storageRead(input.archiveKey),
    updatedBy: input.updatedBy,
  });
}
