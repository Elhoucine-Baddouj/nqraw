import { pgTable, uuid, varchar, text, bigint, timestamp, index } from "drizzle-orm/pg-core";
import { subjectEnum } from "./enums";
import { codeProgramVersions } from "./code-program-versions.schema";

/** Pendant de program_files (cf. program-files.schema.ts) pour les fichiers d'un code programme. */
export const codeProgramFiles = pgTable(
  "code_program_files",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    codeProgramVersionId: uuid("code_program_version_id")
      .notNull()
      .references(() => codeProgramVersions.id, { onDelete: "cascade" }),
    subject: subjectEnum("subject").notNull(),
    relativePath: text("relative_path").notNull(),
    folderCategory: varchar("folder_category", { length: 64 }),
    storageKey: text("storage_key").notNull().unique(),
    mimeType: varchar("mime_type", { length: 128 }).notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("idx_code_program_files_version_subject").on(table.codeProgramVersionId, table.subject)],
);

export type CodeProgramFile = typeof codeProgramFiles.$inferSelect;
export type NewCodeProgramFile = typeof codeProgramFiles.$inferInsert;
