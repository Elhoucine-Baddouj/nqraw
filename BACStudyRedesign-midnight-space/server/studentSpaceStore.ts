import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { and, asc, eq, isNull } from "drizzle-orm";
import { studentSpaceFiles, studentSpaceFolders } from "../drizzle/schema";
import { getDb } from "./db";
import { localMySpaceFallbackEnabled } from "./localMySpaceStore";
import { storagePut, storageRead } from "./storage";

export type StudentSpaceFolder = {
  id: string;
  name: string;
  parentId: string | null;
  createdAtMs: number;
};

export type StudentSpaceFile = {
  id: string;
  folderId: string | null;
  name: string;
  mimeType: string;
  size: number;
  uploadedAtMs: number;
};

type StoredStudentSpaceFile = StudentSpaceFile & {
  studentId: number;
  storageKey: string;
};

type LocalStudentSpaceState = {
  folders: StudentSpaceFolder[];
  files: StoredStudentSpaceFile[];
};

const MIME_TO_EXTENSION: Record<string, string> = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/heic": "heic",
  "image/avif": "avif",
  "image/bmp": "bmp",
};
const MAX_STUDENT_FILE_COUNT = 500;
const MAX_STUDENT_FOLDER_COUNT = 300;
const MAX_STUDENT_STORAGE_BYTES = 500 * 1024 * 1024;
const queues = new Map<string, Promise<unknown>>();

function ownerKey(studentId: number): string {
  if (!Number.isSafeInteger(studentId) || studentId === 0) {
    throw new Error("A valid student identity is required.");
  }
  return studentId < 0 ? `preview-${Math.abs(studentId)}` : `student-${studentId}`;
}

function localRoot(studentId: number): string {
  return path.resolve(
    process.env.MY_SPACE_LOCAL_DATA_DIR || path.join(process.cwd(), ".local-data", "my-space"),
    "student-space",
    ownerKey(studentId),
  );
}

function statePath(studentId: number): string {
  return path.join(localRoot(studentId), "state.json");
}

function serializeLocalMutation<T>(studentId: number, operation: () => Promise<T>): Promise<T> {
  const key = ownerKey(studentId);
  const prior = queues.get(key) ?? Promise.resolve();
  const next = prior.then(operation, operation);
  queues.set(key, next.then(() => undefined, () => undefined));
  return next;
}

async function readLocalState(studentId: number): Promise<LocalStudentSpaceState> {
  try {
    const parsed = JSON.parse(await readFile(statePath(studentId), "utf8")) as Partial<LocalStudentSpaceState>;
    if (!Array.isArray(parsed.folders) || !Array.isArray(parsed.files)) {
      throw new Error("Student Space storage has an invalid format.");
    }
    return { folders: parsed.folders, files: parsed.files };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { folders: [], files: [] };
    throw error;
  }
}

async function writeLocalState(studentId: number, state: LocalStudentSpaceState): Promise<void> {
  const directory = localRoot(studentId);
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const target = statePath(studentId);
  const temporary = `${target}.${randomUUID()}.tmp`;
  await writeFile(temporary, JSON.stringify(state, null, 2), { mode: 0o600 });
  await rename(temporary, target);
}

async function storageMode() {
  const db = await getDb();
  if (db) return { db, local: false as const };
  if (localMySpaceFallbackEnabled()) return { db: null, local: true as const };
  throw new Error("Student file storage is not configured.");
}

function publicFile(file: StoredStudentSpaceFile): StudentSpaceFile {
  const { id, folderId, name, mimeType, size, uploadedAtMs } = file;
  return { id, folderId, name, mimeType, size, uploadedAtMs };
}

export async function listStudentSpaceContents(studentId: number, folderId: string | null) {
  const mode = await storageMode();
  if (mode.local) {
    const state = await readLocalState(studentId);
    return {
      folders: state.folders
        .filter(folder => folder.parentId === folderId)
        .sort((a, b) => a.name.localeCompare(b.name)),
      files: state.files
        .filter(file => file.folderId === folderId)
        .sort((a, b) => b.uploadedAtMs - a.uploadedAtMs)
        .map(publicFile),
    };
  }
  const folderCondition = folderId === null
    ? isNull(studentSpaceFolders.parentId)
    : eq(studentSpaceFolders.parentId, folderId);
  const fileCondition = folderId === null
    ? isNull(studentSpaceFiles.folderId)
    : eq(studentSpaceFiles.folderId, folderId);
  const [folders, files] = await Promise.all([
    mode.db.select({
      id: studentSpaceFolders.id,
      name: studentSpaceFolders.name,
      parentId: studentSpaceFolders.parentId,
      createdAtMs: studentSpaceFolders.createdAtMs,
    }).from(studentSpaceFolders)
      .where(and(eq(studentSpaceFolders.studentId, studentId), folderCondition))
      .orderBy(asc(studentSpaceFolders.name)),
    mode.db.select({
      id: studentSpaceFiles.id,
      studentId: studentSpaceFiles.studentId,
      folderId: studentSpaceFiles.folderId,
      name: studentSpaceFiles.name,
      mimeType: studentSpaceFiles.mimeType,
      size: studentSpaceFiles.size,
      storageKey: studentSpaceFiles.storageKey,
      uploadedAtMs: studentSpaceFiles.uploadedAtMs,
    }).from(studentSpaceFiles)
      .where(and(eq(studentSpaceFiles.studentId, studentId), fileCondition))
      .orderBy(asc(studentSpaceFiles.name)),
  ]);
  return { folders, files: files.map(publicFile) };
}

export async function getStudentSpaceFolder(studentId: number, folderId: string): Promise<StudentSpaceFolder | null> {
  const mode = await storageMode();
  if (mode.local) {
    return (await readLocalState(studentId)).folders.find(folder => folder.id === folderId) ?? null;
  }
  const rows = await mode.db.select({
    id: studentSpaceFolders.id,
    name: studentSpaceFolders.name,
    parentId: studentSpaceFolders.parentId,
    createdAtMs: studentSpaceFolders.createdAtMs,
  }).from(studentSpaceFolders)
    .where(and(eq(studentSpaceFolders.studentId, studentId), eq(studentSpaceFolders.id, folderId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function createStudentSpaceFolder(
  studentId: number,
  name: string,
  parentId: string | null,
): Promise<StudentSpaceFolder> {
  const cleanName = name.trim();
  if (!cleanName || cleanName.length > 80 || /[\u0000-\u001f\u007f]/.test(cleanName)) {
    throw new Error("Folder names must contain 1–80 valid characters.");
  }
  if (parentId) {
    let parent = await getStudentSpaceFolder(studentId, parentId);
    if (!parent) throw new Error("The parent folder was not found.");
    let depth = 1;
    while (parent.parentId) {
      if (depth >= 8) throw new Error("Folders can be nested up to 8 levels deep.");
      parent = await getStudentSpaceFolder(studentId, parent.parentId);
      if (!parent) throw new Error("The parent folder was not found.");
      depth += 1;
    }
  }
  const folder: StudentSpaceFolder = { id: randomUUID(), name: cleanName, parentId, createdAtMs: Date.now() };
  const mode = await storageMode();
  if (mode.local) {
    return serializeLocalMutation(studentId, async () => {
      const state = await readLocalState(studentId);
      if (state.folders.length >= MAX_STUDENT_FOLDER_COUNT) {
        throw new Error(`A student can create up to ${MAX_STUDENT_FOLDER_COUNT} folders.`);
      }
      const duplicate = state.folders.some(item => item.parentId === parentId && item.name.toLocaleLowerCase() === cleanName.toLocaleLowerCase());
      if (duplicate) throw new Error("A folder with that name already exists here.");
      state.folders.push(folder);
      await writeLocalState(studentId, state);
      return folder;
    });
  }
  const existingFolders = await mode.db.select({ id: studentSpaceFolders.id, name: studentSpaceFolders.name, parentId: studentSpaceFolders.parentId })
    .from(studentSpaceFolders)
    .where(eq(studentSpaceFolders.studentId, studentId));
  if (existingFolders.length >= MAX_STUDENT_FOLDER_COUNT) {
    throw new Error(`A student can create up to ${MAX_STUDENT_FOLDER_COUNT} folders.`);
  }
  const duplicate = existingFolders.some(item => item.parentId === parentId && item.name.toLocaleLowerCase() === cleanName.toLocaleLowerCase());
  if (duplicate) throw new Error("A folder with that name already exists here.");
  await mode.db.insert(studentSpaceFolders).values({ ...folder, studentId });
  return folder;
}

export async function storeStudentSpaceFile(input: {
  studentId: number;
  folderId: string | null;
  name: string;
  mimeType: string;
  data: Buffer;
}): Promise<StudentSpaceFile> {
  const extension = MIME_TO_EXTENSION[input.mimeType];
  if (!extension) throw new Error("Only PDF and common image files are supported.");
  if (input.folderId && !(await getStudentSpaceFolder(input.studentId, input.folderId))) {
    throw new Error("The destination folder was not found.");
  }
  const id = randomUUID();
  const uploadedAtMs = Date.now();
  const mode = await storageMode();
  if (mode.local) {
    return serializeLocalMutation(input.studentId, async () => {
      const state = await readLocalState(input.studentId);
      const storedBytes = state.files.reduce((total, file) => total + file.size, 0);
      if (state.files.length >= MAX_STUDENT_FILE_COUNT) {
        throw new Error(`A student can store up to ${MAX_STUDENT_FILE_COUNT} files.`);
      }
      if (storedBytes + input.data.length > MAX_STUDENT_STORAGE_BYTES) {
        throw new Error("This upload would exceed the 500 MB My Space storage limit.");
      }
      const blobs = path.join(localRoot(input.studentId), "files");
      await mkdir(blobs, { recursive: true, mode: 0o700 });
      await writeFile(path.join(blobs, `${id}.${extension}`), input.data, { flag: "wx", mode: 0o600 });
      const file: StoredStudentSpaceFile = {
        id,
        studentId: input.studentId,
        folderId: input.folderId,
        name: input.name,
        mimeType: input.mimeType,
        size: input.data.length,
        storageKey: `local/student-space/${id}.${extension}`,
        uploadedAtMs,
      };
      state.files.push(file);
      await writeLocalState(input.studentId, state);
      return publicFile(file);
    });
  }
  const existingFiles = await mode.db.select({ size: studentSpaceFiles.size })
    .from(studentSpaceFiles)
    .where(eq(studentSpaceFiles.studentId, input.studentId));
  const storedBytes = existingFiles.reduce((total, file) => total + file.size, 0);
  if (existingFiles.length >= MAX_STUDENT_FILE_COUNT) {
    throw new Error(`A student can store up to ${MAX_STUDENT_FILE_COUNT} files.`);
  }
  if (storedBytes + input.data.length > MAX_STUDENT_STORAGE_BYTES) {
    throw new Error("This upload would exceed the 500 MB My Space storage limit.");
  }
  const stored = await storagePut(`student-space/${input.studentId}/${id}.${extension}`, input.data, input.mimeType);
  const file: StoredStudentSpaceFile = {
    id,
    studentId: input.studentId,
    folderId: input.folderId,
    name: input.name,
    mimeType: input.mimeType,
    size: input.data.length,
    storageKey: stored.key,
    uploadedAtMs,
  };
  await mode.db.insert(studentSpaceFiles).values(file);
  return publicFile(file);
}

export async function getStudentSpaceFile(studentId: number, fileId: string): Promise<StoredStudentSpaceFile | null> {
  const mode = await storageMode();
  if (mode.local) {
    return (await readLocalState(studentId)).files.find(file => file.id === fileId) ?? null;
  }
  const rows = await mode.db.select({
    id: studentSpaceFiles.id,
    studentId: studentSpaceFiles.studentId,
    folderId: studentSpaceFiles.folderId,
    name: studentSpaceFiles.name,
    mimeType: studentSpaceFiles.mimeType,
    size: studentSpaceFiles.size,
    storageKey: studentSpaceFiles.storageKey,
    uploadedAtMs: studentSpaceFiles.uploadedAtMs,
  }).from(studentSpaceFiles)
    .where(and(eq(studentSpaceFiles.studentId, studentId), eq(studentSpaceFiles.id, fileId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function readStudentSpaceFile(studentId: number, fileId: string): Promise<{ file: StudentSpaceFile; data: Buffer } | null> {
  const file = await getStudentSpaceFile(studentId, fileId);
  if (!file) return null;
  const mode = await storageMode();
  if (mode.local) {
    const extension = MIME_TO_EXTENSION[file.mimeType];
    if (!extension) return null;
    try {
      const data = await readFile(path.join(localRoot(studentId), "files", `${file.id}.${extension}`));
      return { file: publicFile(file), data };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }
  return { file: publicFile(file), data: await storageRead(file.storageKey) };
}
