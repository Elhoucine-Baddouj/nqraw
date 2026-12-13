import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

export type LocalMySpaceAnnouncement = {
  id: number;
  title: string;
  body: string;
  imageUrl: string | null;
  publishedAtMs: number;
  publishedBy: number;
};

export type LocalMySpaceBook = {
  id: number;
  title: string;
  description: string | null;
  storageKey: string;
  url: string;
  mimeType: string;
  size: number;
  publishedAtMs: number;
  publishedBy: number;
};

type LocalMySpaceState = {
  announcements: LocalMySpaceAnnouncement[];
  books: LocalMySpaceBook[];
};

const MIME_TO_EXTENSION: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

const EXTENSION_TO_MIME: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
};

let mutationQueue: Promise<unknown> = Promise.resolve();

export function localMySpaceFallbackEnabled(): boolean {
  return process.env.NODE_ENV === "development";
}

function localDataDirectory(): string {
  return path.resolve(
    process.env.MY_SPACE_LOCAL_DATA_DIR ||
      path.join(process.cwd(), ".local-data", "my-space"),
  );
}

function stateFilePath(): string {
  return path.join(localDataDirectory(), "announcements.json");
}

async function readState(): Promise<LocalMySpaceState> {
  try {
    const raw = await readFile(stateFilePath(), "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalMySpaceState>;
    if (!Array.isArray(parsed.announcements)) {
      throw new Error("Local My Space data has an invalid format.");
    }
    return {
      announcements: parsed.announcements,
      books: Array.isArray(parsed.books) ? parsed.books : [],
    } as LocalMySpaceState;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return { announcements: [], books: [] };
    }
    throw error;
  }
}

async function writeState(state: LocalMySpaceState): Promise<void> {
  const directory = localDataDirectory();
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const target = stateFilePath();
  const temporary = `${target}.${randomUUID()}.tmp`;
  await writeFile(temporary, JSON.stringify(state, null, 2), { mode: 0o600 });
  await rename(temporary, target);
}

function serializeMutation<T>(operation: () => Promise<T>): Promise<T> {
  const result = mutationQueue.then(operation, operation);
  mutationQueue = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

export async function getLocalMySpaceAnnouncements(): Promise<LocalMySpaceAnnouncement[]> {
  const state = await readState();
  return [...state.announcements].sort((a, b) => b.publishedAtMs - a.publishedAtMs);
}

export async function createLocalMySpaceAnnouncement(input: {
  title: string;
  body: string;
  imageUrl?: string | null;
  publishedBy: number;
}): Promise<LocalMySpaceAnnouncement> {
  return serializeMutation(async () => {
    const state = await readState();
    const announcement: LocalMySpaceAnnouncement = {
      id: state.announcements.reduce((highest, item) => Math.max(highest, item.id), 0) + 1,
      title: input.title,
      body: input.body,
      imageUrl: input.imageUrl || null,
      publishedAtMs: Date.now(),
      publishedBy: input.publishedBy,
    };
    state.announcements.push(announcement);
    await writeState(state);
    return announcement;
  });
}

export async function updateLocalMySpaceAnnouncement(input: {
  id: number;
  title: string;
  body: string;
  imageUrl?: string | null;
}): Promise<void> {
  await serializeMutation(async () => {
    const state = await readState();
    const announcement = state.announcements.find(item => item.id === input.id);
    if (announcement) {
      announcement.title = input.title;
      announcement.body = input.body;
      announcement.imageUrl = input.imageUrl || null;
      await writeState(state);
    }
  });
}

export async function deleteLocalMySpaceAnnouncement(id: number): Promise<void> {
  await serializeMutation(async () => {
    const state = await readState();
    const next = state.announcements.filter(item => item.id !== id);
    if (next.length !== state.announcements.length) {
      await writeState({ ...state, announcements: next });
    }
  });
}

export async function getLocalMySpaceBooks(): Promise<LocalMySpaceBook[]> {
  const state = await readState();
  return [...state.books].sort((a, b) => b.publishedAtMs - a.publishedAtMs);
}

export async function createLocalMySpaceBook(input: {
  title: string;
  description?: string | null;
  storageKey: string;
  url: string;
  mimeType: string;
  size: number;
  publishedBy: number;
}): Promise<LocalMySpaceBook> {
  return serializeMutation(async () => {
    const state = await readState();
    const book: LocalMySpaceBook = {
      id: state.books.reduce((highest, item) => Math.max(highest, item.id), 0) + 1,
      title: input.title,
      description: input.description || null,
      storageKey: input.storageKey,
      url: input.url,
      mimeType: input.mimeType,
      size: input.size,
      publishedAtMs: Date.now(),
      publishedBy: input.publishedBy,
    };
    state.books.push(book);
    await writeState(state);
    return book;
  });
}

export async function updateLocalMySpaceBook(input: {
  id: number;
  title: string;
  description?: string | null;
}): Promise<void> {
  await serializeMutation(async () => {
    const state = await readState();
    const book = state.books.find(item => item.id === input.id);
    if (book) {
      book.title = input.title;
      book.description = input.description || null;
      await writeState(state);
    }
  });
}

export async function deleteLocalMySpaceBook(id: number): Promise<void> {
  await serializeMutation(async () => {
    const state = await readState();
    const book = state.books.find(item => item.id === id);
    if (!book) return;
    await writeState({ ...state, books: state.books.filter(item => item.id !== id) });
    const fileName = localBookFileName(book.storageKey);
    if (fileName) {
      await unlink(path.join(localDataDirectory(), "books", fileName)).catch(error => {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      });
    }
  });
}

export async function saveLocalMySpaceImage(
  data: Buffer,
  mimeType: string,
): Promise<{ key: string; url: string }> {
  const extension = MIME_TO_EXTENSION[mimeType];
  if (!extension) throw new Error("Unsupported local announcement image type.");

  const fileName = `${randomUUID()}.${extension}`;
  const directory = path.join(localDataDirectory(), "images");
  await mkdir(directory, { recursive: true, mode: 0o700 });
  await writeFile(path.join(directory, fileName), data, { flag: "wx", mode: 0o600 });
  return { key: fileName, url: `/my-space-local-images/${fileName}` };
}

export async function readLocalMySpaceImage(
  fileName: string,
): Promise<{ data: Buffer; mimeType: string } | null> {
  const match = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(png|jpe?g|webp|gif)$/i.exec(fileName);
  if (!match) return null;

  const extension = match[2].toLowerCase();
  const mimeType = EXTENSION_TO_MIME[extension];
  if (!mimeType) return null;

  try {
    const data = await readFile(path.join(localDataDirectory(), "images", fileName));
    return { data, mimeType };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

function localBookFileName(storageKey: string): string | null {
  const match = /^local\/my-space\/books\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf)$/i.exec(storageKey);
  return match?.[1] || null;
}

export async function saveLocalMySpaceBook(
  data: Buffer,
): Promise<{ key: string; url: string }> {
  const fileName = `${randomUUID()}.pdf`;
  const directory = path.join(localDataDirectory(), "books");
  await mkdir(directory, { recursive: true, mode: 0o700 });
  await writeFile(path.join(directory, fileName), data, { flag: "wx", mode: 0o600 });
  return {
    key: `local/my-space/books/${fileName}`,
    url: `/my-space-local-books/${fileName}`,
  };
}

export async function readLocalMySpaceBook(fileName: string): Promise<Buffer | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/i.test(fileName)) {
    return null;
  }
  try {
    return await readFile(path.join(localDataDirectory(), "books", fileName));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}
