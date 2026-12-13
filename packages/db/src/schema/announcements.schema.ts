import { pgTable, uuid, varchar, text, timestamp, index } from "drizzle-orm/pg-core";
import { admins } from "./admins.schema";

export const announcements = pgTable(
  "announcements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: varchar("title", { length: 200 }).notNull(),
    message: text("message").notNull(),
    imageStorageKey: text("image_storage_key"),
    createdByAdminId: uuid("created_by_admin_id")
      .notNull()
      .references(() => admins.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("idx_announcements_created_at").on(table.createdAt.desc())],
);

export type Announcement = typeof announcements.$inferSelect;
export type NewAnnouncement = typeof announcements.$inferInsert;
