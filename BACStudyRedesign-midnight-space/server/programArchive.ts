import path from "node:path";
import yauzl, { type Entry, type ZipFile } from "yauzl";
import {
  MAX_PROGRAM_FILE_BYTES,
  MAX_PROGRAM_FILES,
  MAX_PROGRAM_UNCOMPRESSED_BYTES,
  PROGRAM_SUBJECTS,
  programFolderRank,
  programSubjectFromFolder,
  type ProgramSubject,
} from "../shared/program";

type ArchiveFile = {
  subject: ProgramSubject;
  name: string;
  relativePath: string;
  size: number;
  data: Buffer;
};

function openZip(buffer: Buffer): Promise<ZipFile> {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(
      buffer,
      { lazyEntries: true, decodeStrings: true, autoClose: false },
      (error, zipFile) => {
        if (error || !zipFile) return reject(error ?? new Error("Unable to open ZIP archive."));
        resolve(zipFile);
      },
    );
  });
}

function normalizeArchivePath(fileName: string): string {
  const normalized = fileName.replaceAll("\\", "/").replace(/^\.\//, "");
  if (
    normalized.startsWith("/") ||
    /^[A-Za-z]:\//.test(normalized) ||
    normalized.split("/").includes("..")
  ) {
    throw new Error(`Unsafe archive path: ${fileName}`);
  }
  return normalized;
}

function getContentRoot(paths: string[]): string {
  const candidates = paths
    .filter(entryPath => entryPath && !entryPath.startsWith("__MACOSX/"))
    .map(entryPath => entryPath.split("/").filter(Boolean));
  if (!candidates.length) throw new Error("The ZIP archive is empty.");

  const maxDepth = Math.max(...candidates.map(parts => parts.length));
  for (let depth = 0; depth < maxDepth; depth += 1) {
    const prefixes = new Map<string, Set<ProgramSubject>>();
    for (const parts of candidates) {
      const subject = programSubjectFromFolder(parts[depth] ?? "");
      if (!subject) continue;
      const prefix = parts.slice(0, depth).join("/");
      const subjects = prefixes.get(prefix) ?? new Set<ProgramSubject>();
      subjects.add(subject);
      prefixes.set(prefix, subjects);
    }
    for (const [prefix, subjects] of Array.from(prefixes.entries())) {
      if (PROGRAM_SUBJECTS.every(subject => subjects.has(subject))) {
        return prefix ? `${prefix}/` : "";
      }
    }
  }

  return "";
}

function readEntry(zipFile: ZipFile, entry: Entry): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    zipFile.openReadStream(entry, (error, stream) => {
      if (error || !stream) return reject(error ?? new Error("Unable to read ZIP entry."));
      const chunks: Buffer[] = [];
      let total = 0;
      stream.on("data", chunk => {
        total += chunk.length;
        if (total > MAX_PROGRAM_FILE_BYTES) {
          stream.destroy(new Error(`File exceeds ${MAX_PROGRAM_FILE_BYTES} byte limit.`));
          return;
        }
        chunks.push(Buffer.from(chunk));
      });
      stream.on("error", reject);
      stream.on("end", () => resolve(Buffer.concat(chunks)));
    });
  });
}

export async function extractProgramArchive(buffer: Buffer): Promise<ArchiveFile[]> {
  const zipFile = await openZip(buffer);
  const entries: Entry[] = [];

  await new Promise<void>((resolve, reject) => {
    zipFile.on("entry", entry => {
      entries.push(entry);
      zipFile.readEntry();
    });
    zipFile.on("end", resolve);
    zipFile.on("error", reject);
    zipFile.readEntry();
  });

  const normalizedEntries = entries.map(entry => ({
    entry,
    path: normalizeArchivePath(entry.fileName),
  }));
  const root = getContentRoot(normalizedEntries.map(item => item.path));
  const subjectPresence = new Set<ProgramSubject>();
  const fileEntries: Array<{ entry: Entry; subject: ProgramSubject; relativePath: string }> = [];
  let totalUncompressedBytes = 0;

  for (const item of normalizedEntries) {
    if (!item.path.startsWith(root)) continue;
    const localPath = item.path.slice(root.length);
    if (!localPath || localPath.startsWith("__MACOSX/")) continue;

    const parts = localPath.split("/").filter(Boolean);
    const topFolder = parts[0];
    const subject = programSubjectFromFolder(topFolder ?? "");
    if (subject) subjectPresence.add(subject);

    const isDirectory = item.path.endsWith("/");
    if (isDirectory) continue;
    if (!subject) {
      throw new Error(`Unexpected top-level item "${topFolder}". Only the five subject folders are allowed.`);
    }
    if (parts.length < 2) {
      throw new Error(`Files must be inside a subject folder: ${localPath}`);
    }
    if (item.entry.uncompressedSize > MAX_PROGRAM_FILE_BYTES) {
      throw new Error(`"${localPath}" is larger than the per-file limit.`);
    }

    totalUncompressedBytes += item.entry.uncompressedSize;
    if (totalUncompressedBytes > MAX_PROGRAM_UNCOMPRESSED_BYTES) {
      throw new Error("The extracted archive is too large.");
    }
    fileEntries.push({
      entry: item.entry,
      subject,
      relativePath: parts.slice(1).join("/"),
    });
  }

  const missingSubjects = PROGRAM_SUBJECTS.filter(subject => !subjectPresence.has(subject));
  if (missingSubjects.length) {
    throw new Error(`Missing required subject folder${missingSubjects.length > 1 ? "s" : ""}: ${missingSubjects.join(", ")}.`);
  }
  if (fileEntries.length > MAX_PROGRAM_FILES) {
    throw new Error(`The ZIP contains too many files. Maximum: ${MAX_PROGRAM_FILES}.`);
  }

  const result: ArchiveFile[] = [];
  for (const item of fileEntries) {
    const data = await readEntry(zipFile, item.entry);
    result.push({
      subject: item.subject,
      name: path.posix.basename(item.relativePath),
      relativePath: item.relativePath,
      size: data.length,
      data,
    });
  }
  zipFile.close();

  return result.sort((a, b) => {
    const subjectDifference = PROGRAM_SUBJECTS.indexOf(a.subject) - PROGRAM_SUBJECTS.indexOf(b.subject);
    const folderDifference = programFolderRank(a.relativePath) - programFolderRank(b.relativePath);
    return subjectDifference || folderDifference || a.relativePath.localeCompare(b.relativePath, undefined, { numeric: true });
  });
}
