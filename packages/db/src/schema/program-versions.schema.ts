import { sql } from "drizzle-orm";
import { pgTable, uuid, integer, varchar, boolean, bigint, text, timestamp, uniqueIndex, index } from "drizzle-orm/pg-core";
import { filiereEnum, programVersionStatusEnum } from "./enums";
import { admins } from "./admins.schema";

/** Cf. DATABASE_DESIGN.md §2.3 — une seule version active par filière à la fois (index unique partiel). */
export const programVersions = pgTable(
  "program_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    filiere: filiereEnum("filiere").notNull(),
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
    uniqueIndex("uq_program_versions_active_per_filiere").on(table.filiere).where(sql`${table.isActive} = true`),
    index("idx_program_versions_filiere_version").on(table.filiere, table.versionNumber.desc()),
  ],
);

export type ProgramVersion = typeof programVersions.$inferSelect;
export type NewProgramVersion = typeof programVersions.$inferInsert;
