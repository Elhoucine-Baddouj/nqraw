import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import crypto from "node:crypto";
import path from "node:path";
import {
  PROGRAM_CATEGORIES,
  PROGRAM_SUBJECTS,
  type ProgramCatalog,
  type ProgramCategory as ProgramCategoryCode,
  type ProgramSubject,
} from "../shared/program";

type StoredProgramFile = {
  id: number;
  category: ProgramCategoryCode;
  version: string;
  updatedAtMs: number;
  subject: ProgramSubject;
  name: string;
  relativePath: string;
  storageKey: string;
  url: string;
  mimeType: string;
  size: number;
  sortOrder: number;
};

type StoredProgramCategory = {
  category: ProgramCategoryCode;
  version: string;
  zipName: string;
  fileCount: number;
  totalBytes: number;
  updatedAtMs: number;
  updatedBy: number;
};

type LocalProgramState = {
  categories: StoredProgramCategory[];
  files: StoredProgramFile[];
};

function dataDirectory(): string {
  return path.resolve(process.env.LOCAL_PROGRAM_DATA_DIR || path.join(process.cwd(), ".local-data", "program"));
}

function statePath(): string {
  return path.join(dataDirectory(), "catalog.json");
}

async function readState(): Promise<LocalProgramState> {
  try {
    const parsed = JSON.parse(await readFile(statePath(), "utf8")) as Partial<LocalProgramState>;
    return {
      categories: Array.isArray(parsed.categories) ? parsed.categories : [],
      files: Array.isArray(parsed.files) ? parsed.files : [],
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { categories: [], files: [] };
    throw error;
  }
}

async function writeState(state: LocalProgramState): Promise<void> {
  const directory = dataDirectory();
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const target = statePath();
  const temporary = `${target}.${crypto.randomUUID()}.tmp`;
  await writeFile(temporary, JSON.stringify(state, null, 2), { mode: 0o600 });
  await rename(temporary, target);
}

function emptySubjects(): ProgramCatalog["subjects"] {
  return Object.fromEntries(PROGRAM_SUBJECTS.map(subject => [subject, []])) as unknown as ProgramCatalog["subjects"];
}

export async function replaceLocalProgramCategory(input: {
  category: ProgramCategoryCode;
  version: string;
  zipName: string;
  updatedBy: number;
  updatedAtMs: number;
  files: Omit<StoredProgramFile, "id" | "category" | "version" | "updatedAtMs">[];
}) {
  const state = await readState();
  const remainingFiles = state.files.filter(file => file.category !== input.category);
  const nextId = Math.max(0, ...state.files.map(file => file.id)) + 1;
  const files = input.files.map((file, index) => ({
    ...file,
    id: nextId + index,
    category: input.category,
    version: input.version,
    updatedAtMs: input.updatedAtMs,
  }));
  const category: StoredProgramCategory = {
    category: input.category,
    version: input.version,
    zipName: input.zipName,
    fileCount: files.length,
    totalBytes: files.reduce((sum, file) => sum + file.size, 0),
    updatedAtMs: input.updatedAtMs,
    updatedBy: input.updatedBy,
  };
  await writeState({
    categories: [...state.categories.filter(item => item.category !== input.category), category],
    files: [...remainingFiles, ...files],
  });
  return { fileCount: category.fileCount, totalBytes: category.totalBytes };
}

export async function getLocalProgramFileById(id: number): Promise<StoredProgramFile | undefined> {
  return (await readState()).files.find(file => file.id === id);
}

export async function getLocalProgramCatalog(category: ProgramCategoryCode): Promise<ProgramCatalog> {
  const state = await readState();
  const release = state.categories.find(item => item.category === category);
  const subjects = emptySubjects();
  for (const file of state.files.filter(item => item.category === category && item.version === release?.version).sort((a, b) => a.sortOrder - b.sortOrder)) {
    subjects[file.subject].push({
      id: file.id,
      name: file.name,
      relativePath: file.relativePath,
      url: file.url,
      mimeType: file.mimeType,
      size: file.size,
    });
  }
  return {
    category,
    version: release?.version ?? null,
    zipName: release?.zipName ?? null,
    fileCount: release?.fileCount ?? 0,
    totalBytes: release?.totalBytes ?? 0,
    updatedAtMs: release?.updatedAtMs ?? null,
    subjects,
  };
}

export async function listLocalProgramCategoryStatus() {
  const state = await readState();
  return PROGRAM_CATEGORIES.map(category => {
    const release = state.categories.find(item => item.category === category);
    return {
      category,
      zipName: release?.zipName ?? null,
      version: release?.version ?? null,
      fileCount: release?.fileCount ?? 0,
      totalBytes: release?.totalBytes ?? 0,
      updatedAtMs: release?.updatedAtMs ?? null,
    };
  });
}
