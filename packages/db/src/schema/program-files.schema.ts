import { pgTable, uuid, varchar, text, bigint, timestamp, index } from "drizzle-orm/pg-core";
import { subjectEnum } from "./enums";
import { programVersions } from "./program-versions.schema";

/**
 * Pas de table "dossiers" : l'arborescence est entièrement dérivée de `relativePath` à la
 * lecture (DATABASE_DESIGN.md §2.4) — aucun dossier vide créé artificiellement.
 */
export const programFiles = pgTable(
  "program_files",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    programVersionId: uuid("program_version_id")
      .notNull()
      .references(() => programVersions.id, { onDelete: "cascade" }),
    subject: subjectEnum("subject").notNull(),
    relativePath: text("relative_path").notNull(),
    folderCategory: varchar("folder_category", { length: 64 }),
    storageKey: text("storage_key").notNull().unique(),
    mimeType: varchar("mime_type", { length: 128 }).notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("idx_program_files_version_subject").on(table.programVersionId, table.subject)],
);

export type ProgramFile = typeof programFiles.$inferSelect;
export type NewProgramFile = typeof programFiles.$inferInsert;
