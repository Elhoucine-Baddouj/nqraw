import { and, eq, like, or, sql, type SQL } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  type InsertUser,
  type InsertStudent,
  programCategories,
  programFiles,
  students,
  type Student,
  type StudentIdentity,
  users,
} from "../drizzle/schema";
import {
  PROGRAM_CATEGORIES,
  PROGRAM_SUBJECTS,
  type ProgramCatalog,
  type ProgramCategory as ProgramCategoryCode,
  type ProgramSubject,
} from "../shared/program";
import { mySpaceAnnouncements, mySpaceBooks } from "../drizzle/schema";
import { ENV } from './_core/env';
import {
  createLocalMySpaceAnnouncement,
  createLocalMySpaceBook,
  deleteLocalMySpaceAnnouncement,
  deleteLocalMySpaceBook,
  getLocalMySpaceAnnouncements,
  getLocalMySpaceBooks,
  localMySpaceFallbackEnabled,
  updateLocalMySpaceAnnouncement,
  updateLocalMySpaceBook,
} from "./localMySpaceStore";

import {
  getLocalProgramCatalog,
  getLocalProgramFileById,
  listLocalProgramCategoryStatus,
  replaceLocalProgramCategory,
} from "./localProgramStore";

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

const studentIdentitySelection = {
  id: students.id,
  username: students.username,
  fullName: students.fullName,
  email: students.email,
  phoneNumber: students.phoneNumber,
  filiere: students.filiere,
  createdAt: students.createdAt,
  updatedAt: students.updatedAt,
  lastSignedIn: students.lastSignedIn,
};

export async function listStudents(filters: {
  search?: string;
  filiere?: ProgramCategoryCode;
} = {}): Promise<StudentIdentity[]> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available.");
  const conditions: SQL[] = [];
  if (filters.filiere) conditions.push(eq(students.filiere, filters.filiere));
  const search = filters.search?.trim();
  if (search) {
    const pattern = `%${search}%`;
    const matchingProfile = or(
      like(students.fullName, pattern),
      like(students.username, pattern),
    );
    if (matchingProfile) conditions.push(matchingProfile);
  }

  const selection = db.select(studentIdentitySelection).from(students);
  return conditions.length
    ? selection.where(and(...conditions)).orderBy(students.username)
    : selection.orderBy(students.username);
}

/** Internal authentication lookup; passwordHash never leaves server-side auth code. */
export async function getStudentByUsername(username: string): Promise<Student | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(students).where(eq(students.username, username)).limit(1);
  return result[0];
}

/** Session lookup is constrained by both account ID and credential version. */
export async function getStudentSessionIdentity(
  id: number,
  sessionVersion: number,
): Promise<StudentIdentity | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select(studentIdentitySelection)
    .from(students)
    .where(and(eq(students.id, id), eq(students.sessionVersion, sessionVersion)))
    .limit(1);
  return result[0];
}

export async function createStudentAccount(
  input: Pick<InsertStudent, "username" | "fullName" | "email" | "phoneNumber" | "filiere" | "passwordHash">,
): Promise<StudentIdentity | undefined> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available.");
  await db.insert(students).values(input);
  const result = await db
    .select(studentIdentitySelection)
    .from(students)
    .where(eq(students.username, input.username))
    .limit(1);
  return result[0];
}

export async function updateStudentAccount(input: {
  id: number;
  username?: string;
  fullName?: string;
  email?: string;
  phoneNumber?: string;
  filiere?: ProgramCategoryCode;
}): Promise<StudentIdentity | undefined> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available.");
  const { id, ...patch } = input;
  await db.update(students).set(patch).where(eq(students.id, id));
  const result = await db
    .select(studentIdentitySelection)
    .from(students)
    .where(eq(students.id, id))
    .limit(1);
  return result[0];
}

export async function changeStudentPassword(id: number, passwordHash: string): Promise<boolean> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available.");
  await db
    .update(students)
    .set({ passwordHash, sessionVersion: sql`${students.sessionVersion} + 1` })
    .where(eq(students.id, id));
  const result = await db.select({ id: students.id }).from(students).where(eq(students.id, id)).limit(1);
  return result.length > 0;
}

export async function recordStudentLogin(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available.");
  await db.update(students).set({ lastSignedIn: new Date() }).where(eq(students.id, id));
}

export async function deleteStudentAccount(id: number): Promise<boolean> {
  const db = await getDb();
  if (!db) throw new Error("Database is not available.");
  const existing = await db.select({ id: students.id }).from(students).where(eq(students.id, id)).limit(1);
  if (!existing.length) return false;
  await db.delete(students).where(eq(students.id, id));
  return true;
}

type StoredProgramFile = {
  subject: ProgramSubject;
  name: string;
  relativePath: string;
  storageKey: string;
  url: string;
  mimeType: string;
  size: number;
  sortOrder: number;
};

export async function replaceProgramCategory(input: {
  category: ProgramCategoryCode;
  version: string;
  zipName: string;
  updatedBy: number;
  updatedAtMs: number;
  files: StoredProgramFile[];
}) {
  const db = await getDb();
  if (!db) return replaceLocalProgramCategory(input);

  const totalBytes = input.files.reduce((sum, file) => sum + file.size, 0);
  await db.transaction(async tx => {
    await tx.delete(programFiles).where(eq(programFiles.category, input.category));
    if (input.files.length) {
      await tx.insert(programFiles).values(
        input.files.map(file => ({
          category: input.category,
          version: input.version,
          updatedAtMs: input.updatedAtMs,
          ...file,
        })),
      );
    }
    await tx
      .insert(programCategories)
      .values({
        category: input.category,
        version: input.version,
        zipName: input.zipName,
        fileCount: input.files.length,
        totalBytes,
        updatedAtMs: input.updatedAtMs,
        updatedBy: input.updatedBy,
      })
      .onDuplicateKeyUpdate({
        set: {
          version: input.version,
          zipName: input.zipName,
          fileCount: input.files.length,
          totalBytes,
          updatedAtMs: input.updatedAtMs,
          updatedBy: input.updatedBy,
        },
      });
  });

  return { fileCount: input.files.length, totalBytes };
}

export async function getProgramFileById(id: number) {
  const db = await getDb();
  if (!db) return getLocalProgramFileById(id);
  const result = await db.select().from(programFiles).where(eq(programFiles.id, id)).limit(1);
  return result[0];
}

export async function getProgramCatalog(category: ProgramCategoryCode): Promise<ProgramCatalog> {
  const db = await getDb();
  const emptySubjects = Object.fromEntries(
    PROGRAM_SUBJECTS.map(subject => [subject, []]),
  ) as unknown as ProgramCatalog["subjects"];

  if (!db) return getLocalProgramCatalog(category);

  const releases = await db
    .select()
    .from(programCategories)
    .where(eq(programCategories.category, category))
    .limit(1);
  const release = releases[0];
  if (!release) {
    return {
      category,
      version: null,
      zipName: null,
      fileCount: 0,
      totalBytes: 0,
      updatedAtMs: null,
      subjects: emptySubjects,
    };
  }

  const files = await db
    .select()
    .from(programFiles)
    .where(
      and(
        eq(programFiles.category, category),
        eq(programFiles.version, release.version),
      ),
    )
    .orderBy(programFiles.sortOrder);

  for (const file of files) {
    emptySubjects[file.subject].push({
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
    version: release.version,
    zipName: release.zipName,
    fileCount: release.fileCount,
    totalBytes: release.totalBytes,
    updatedAtMs: release.updatedAtMs,
    subjects: emptySubjects,
  };
}

export async function listProgramCategoryStatus() {
  const db = await getDb();
  if (!db) return listLocalProgramCategoryStatus();
  const releases = db ? await db.select().from(programCategories) : [];
  return PROGRAM_CATEGORIES.map(category => {
    const release = releases.find(item => item.category === category);
    return {
      category,
      version: release?.version ?? null,
      zipName: release?.zipName ?? null,
      fileCount: release?.fileCount ?? 0,
      totalBytes: release?.totalBytes ?? 0,
      updatedAtMs: release?.updatedAtMs ?? null,
    };
  });
}

export async function getMySpaceFeed() {
  const db = await getDb();
  if (!db) {
    if (!localMySpaceFallbackEnabled()) return { announcements: [], books: [] };
    const [localAnnouncements, localBooks] = await Promise.all([
      getLocalMySpaceAnnouncements(),
      getLocalMySpaceBooks(),
    ]);
    return {
      announcements: localAnnouncements.map(item => ({
        id: item.id,
        kind: "announcement" as const,
        title: item.title,
        body: item.body,
        imageUrl: item.imageUrl,
        publishedAtMs: item.publishedAtMs,
      })),
      books: localBooks.map(item => ({
        id: item.id,
        kind: "book" as const,
        title: item.title,
        description: item.description,
        url: item.url,
        mimeType: item.mimeType,
        size: item.size,
        publishedAtMs: item.publishedAtMs,
      })),
    };
  }
  const [announcements, books] = await Promise.all([
    db.select().from(mySpaceAnnouncements).orderBy(mySpaceAnnouncements.publishedAtMs),
    db.select().from(mySpaceBooks).orderBy(mySpaceBooks.publishedAtMs),
  ]);
  return {
    announcements: announcements.reverse().map(item => ({
      id: item.id,
      kind: "announcement" as const,
      title: item.title,
      body: item.body,
      imageUrl: item.imageUrl,
      publishedAtMs: item.publishedAtMs,
    })),
    books: books.reverse().map(item => ({
      id: item.id,
      kind: "book" as const,
      title: item.title,
      description: item.description,
      url: item.url,
      mimeType: item.mimeType,
      size: item.size,
      publishedAtMs: item.publishedAtMs,
    })),
  };
}

export async function createMySpaceAnnouncement(input: {
  title: string;
  body: string;
  imageUrl?: string | null;
  publishedBy: number;
}) {
  const db = await getDb();
  if (!db) {
    if (localMySpaceFallbackEnabled()) {
      const announcement = await createLocalMySpaceAnnouncement(input);
      return { publishedAtMs: announcement.publishedAtMs };
    }
    throw new Error("Database is not available.");
  }
  const publishedAtMs = Date.now();
  await db.insert(mySpaceAnnouncements).values({ ...input, imageUrl: input.imageUrl || null, publishedAtMs });
  return { publishedAtMs };
}

export async function createMySpaceBook(input: {
  title: string;
  description?: string | null;
  storageKey: string;
  url: string;
  mimeType: string;
  size: number;
  publishedBy: number;
}) {
  const db = await getDb();
  if (!db) {
    if (localMySpaceFallbackEnabled()) {
      const book = await createLocalMySpaceBook(input);
      return { publishedAtMs: book.publishedAtMs };
    }
    throw new Error("Database is not available.");
  }
  const publishedAtMs = Date.now();
  await db.insert(mySpaceBooks).values({ ...input, description: input.description || null, publishedAtMs });
  return { publishedAtMs };
}

export async function getMySpaceAdminContent() {
  const db = await getDb();
  if (!db) {
    if (!localMySpaceFallbackEnabled()) return { announcements: [], books: [] };
    const [announcements, books] = await Promise.all([
      getLocalMySpaceAnnouncements(),
      getLocalMySpaceBooks(),
    ]);
    return { announcements, books };
  }
  const [announcements, books] = await Promise.all([
    db.select().from(mySpaceAnnouncements).orderBy(mySpaceAnnouncements.publishedAtMs),
    db.select().from(mySpaceBooks).orderBy(mySpaceBooks.publishedAtMs),
  ]);
  return { announcements: announcements.reverse(), books: books.reverse() };
}

export async function updateMySpaceAnnouncement(input: {
  id: number;
  title: string;
  body: string;
  imageUrl?: string | null;
}) {
  const db = await getDb();
  if (!db) {
    if (localMySpaceFallbackEnabled()) {
      await updateLocalMySpaceAnnouncement(input);
      return { success: true as const };
    }
    throw new Error("Database is not available.");
  }
  await db.update(mySpaceAnnouncements).set({
    title: input.title,
    body: input.body,
    imageUrl: input.imageUrl || null,
  }).where(eq(mySpaceAnnouncements.id, input.id));
  return { success: true as const };
}

export async function deleteMySpaceAnnouncement(id: number) {
  const db = await getDb();
  if (!db) {
    if (localMySpaceFallbackEnabled()) {
      await deleteLocalMySpaceAnnouncement(id);
      return { success: true as const };
    }
    throw new Error("Database is not available.");
  }
  await db.delete(mySpaceAnnouncements).where(eq(mySpaceAnnouncements.id, id));
  return { success: true as const };
}

export async function updateMySpaceBook(input: { id: number; title: string; description?: string | null }) {
  const db = await getDb();
  if (!db) {
    if (localMySpaceFallbackEnabled()) {
      await updateLocalMySpaceBook(input);
      return { success: true as const };
    }
    throw new Error("Database is not available.");
  }
  await db.update(mySpaceBooks).set({ title: input.title, description: input.description || null }).where(eq(mySpaceBooks.id, input.id));
  return { success: true as const };
}

export async function deleteMySpaceBook(id: number) {
  const db = await getDb();
  if (!db) {
    if (localMySpaceFallbackEnabled()) {
      await deleteLocalMySpaceBook(id);
      return { success: true as const };
    }
    throw new Error("Database is not available.");
  }
  await db.delete(mySpaceBooks).where(eq(mySpaceBooks.id, id));
  return { success: true as const };
}
