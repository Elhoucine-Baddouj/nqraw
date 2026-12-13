import { pgTable, uuid, varchar, text, bigint, timestamp, index, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { admins } from "./admins.schema";

export const pdfLibraryItems = pgTable(
  "pdf_library_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description"),
    storageKey: text("storage_key").notNull().unique(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    createdByAdminId: uuid("created_by_admin_id")
      .notNull()
      .references(() => admins.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_pdf_library_created_at").on(table.createdAt.desc()),
    check("chk_pdf_library_size_bytes", sql`${table.sizeBytes} <= 209715200`),
  ],
);

export type PdfLibraryItem = typeof pdfLibraryItems.$inferSelect;
export type NewPdfLibraryItem = typeof pdfLibraryItems.$inferInsert;
