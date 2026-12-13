import { pgTable, uuid, varchar, text, bigint, timestamp, index } from "drizzle-orm/pg-core";
import { students } from "./students.schema";
import { studentSpaceFolders } from "./student-space-folders.schema";

export const studentSpaceFiles = pgTable(
  "student_space_files",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    folderId: uuid("folder_id").references(() => studentSpaceFolders.id, { onDelete: "cascade" }),
    filename: varchar("filename", { length: 255 }).notNull(),
    storageKey: text("storage_key").notNull().unique(),
    mimeType: varchar("mime_type", { length: 128 }).notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("idx_ssfile_student_folder").on(table.studentId, table.folderId)],
);

export type StudentSpaceFile = typeof studentSpaceFiles.$inferSelect;
export type NewStudentSpaceFile = typeof studentSpaceFiles.$inferInsert;
