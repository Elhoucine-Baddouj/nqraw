import { pgTable, uuid, varchar, timestamp, index } from "drizzle-orm/pg-core";
import { students } from "./students.schema";

export const studentSpaceFolders = pgTable(
  "student_space_folders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    parentFolderId: uuid("parent_folder_id").references((): any => studentSpaceFolders.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 255 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("idx_ssf_student_parent").on(table.studentId, table.parentFolderId)],
);

export type StudentSpaceFolder = typeof studentSpaceFolders.$inferSelect;
export type NewStudentSpaceFolder = typeof studentSpaceFolders.$inferInsert;
