import { sql } from "drizzle-orm";
import { pgTable, uuid, integer, varchar, boolean, bigint, text, timestamp, uniqueIndex, index } from "drizzle-orm/pg-core";
import { programVersionStatusEnum } from "./enums";
import { admins } from "./admins.schema";
import { codePrograms } from "./code-programs.schema";

/** Pendant de program_versions (cf. program-versions.schema.ts) : une seule version active par code programme. */
export const codeProgramVersions = pgTable(
  "code_program_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    codeProgramId: uuid("code_program_id")
      .notNull()
      .references(() => codePrograms.id, { onDelete: "cascade" }),
    versionNumber: integer("version_number").notNull(),
    status: programVersionStatusEnum("status").notNull().default("staging"),
    zipOriginalFilename: varchar("zip_original_filename", { length: 255 }).notNull(),
    fileCount: integer("file_count").notNull().default(0),
    totalSizeBytes: bigint("total_size_bytes", { mode: "number" }).notNull().default(0),
    isActive: boolean("is_active").notNull().default(false),
    publishedByAdminId: uuid("published_by_admin_id").references(() => admins.id),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    failureReason: text("failure_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_code_program_versions_active_per_code_program").on(table.codeProgramId).where(sql`${table.isActive} = true`),
    index("idx_code_program_versions_code_program_version").on(table.codeProgramId, table.versionNumber.desc()),
  ],
);

export type CodeProgramVersion = typeof codeProgramVersions.$inferSelect;
export type NewCodeProgramVersion = typeof codeProgramVersions.$inferInsert;
