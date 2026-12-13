import { bigint, index, int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const students = mysqlTable("students", {
  id: int("id").autoincrement().primaryKey(),
  username: varchar("username", { length: 32 }).notNull().unique(),
  fullName: varchar("fullName", { length: 160 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  phoneNumber: varchar("phoneNumber", { length: 16 }).notNull(),
  filiere: mysqlEnum("filiere", ["SM", "PC", "SVT"]).notNull(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  sessionVersion: int("sessionVersion").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Student = typeof students.$inferSelect;
export type InsertStudent = typeof students.$inferInsert;
export type StudentIdentity = Pick<
  Student,
  | "id"
  | "username"
  | "fullName"
  | "email"
  | "phoneNumber"
  | "filiere"
  | "createdAt"
  | "updatedAt"
  | "lastSignedIn"
>;

export const programCategories = mysqlTable("program_categories", {
  category: mysqlEnum("category", ["SM", "PC", "SVT"]).primaryKey(),
  version: varchar("version", { length: 36 }).notNull(),
  zipName: varchar("zipName", { length: 255 }).notNull(),
  fileCount: int("fileCount").notNull(),
  totalBytes: int("totalBytes").notNull(),
  updatedAtMs: bigint("updatedAtMs", { mode: "number" }).notNull(),
  updatedBy: int("updatedBy").notNull(),
});

export const programFiles = mysqlTable(
  "program_files",
  {
    id: int("id").autoincrement().primaryKey(),
    category: mysqlEnum("category", ["SM", "PC", "SVT"]).notNull(),
    subject: mysqlEnum("subject", [
      "Math",
      "Physics",
      "SVT",
      "English",
      "Philosophy",
    ]).notNull(),
    version: varchar("version", { length: 36 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    relativePath: text("relativePath").notNull(),
    storageKey: varchar("storageKey", { length: 1024 }).notNull(),
    url: text("url").notNull(),
    mimeType: varchar("mimeType", { length: 255 }).notNull(),
    size: int("size").notNull(),
    sortOrder: int("sortOrder").notNull(),
    updatedAtMs: bigint("updatedAtMs", { mode: "number" }).notNull(),
  },
  table => [
    index("program_files_category_version_idx").on(table.category, table.version),
    index("program_files_subject_idx").on(table.category, table.subject),
  ],
);

export const mySpaceAnnouncements = mysqlTable("my_space_announcements", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  body: text("body").notNull(),
  imageUrl: text("imageUrl"),
  publishedAtMs: bigint("publishedAtMs", { mode: "number" }).notNull(),
  publishedBy: int("publishedBy").notNull(),
});

export const mySpaceBooks = mysqlTable("my_space_books", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  storageKey: varchar("storageKey", { length: 1024 }).notNull(),
  url: text("url").notNull(),
  mimeType: varchar("mimeType", { length: 255 }).notNull(),
  size: int("size").notNull(),
  publishedAtMs: bigint("publishedAtMs", { mode: "number" }).notNull(),
  publishedBy: int("publishedBy").notNull(),
});

export const studentSpaceFolders = mysqlTable(
  "student_space_folders",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    studentId: int("studentId").notNull(),
    parentId: varchar("parentId", { length: 36 }),
    name: varchar("name", { length: 80 }).notNull(),
    createdAtMs: bigint("createdAtMs", { mode: "number" }).notNull(),
  },
  table => [
    index("student_space_folders_owner_parent_idx").on(table.studentId, table.parentId),
  ],
);

export const studentSpaceFiles = mysqlTable(
  "student_space_files",
  {
    id: varchar("id", { length: 36 }).primaryKey(),
    studentId: int("studentId").notNull(),
    folderId: varchar("folderId", { length: 36 }),
    name: varchar("name", { length: 180 }).notNull(),
    mimeType: varchar("mimeType", { length: 64 }).notNull(),
    size: int("size").notNull(),
    storageKey: varchar("storageKey", { length: 1024 }).notNull(),
    uploadedAtMs: bigint("uploadedAtMs", { mode: "number" }).notNull(),
  },
  table => [
    index("student_space_files_owner_folder_idx").on(table.studentId, table.folderId),
  ],
);

export type ProgramCategory = typeof programCategories.$inferSelect;
export type ProgramFile = typeof programFiles.$inferSelect;
export type MySpaceAnnouncement = typeof mySpaceAnnouncements.$inferSelect;
export type MySpaceBook = typeof mySpaceBooks.$inferSelect;
export type StudentSpaceFolderRow = typeof studentSpaceFolders.$inferSelect;
export type StudentSpaceFileRow = typeof studentSpaceFiles.$inferSelect;
