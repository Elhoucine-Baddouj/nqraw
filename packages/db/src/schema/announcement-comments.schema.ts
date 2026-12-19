import { pgTable, uuid, varchar, timestamp, index } from "drizzle-orm/pg-core";
import { announcements } from "./announcements.schema";
import { students } from "./students.schema";

export const announcementComments = pgTable(
  "announcement_comments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    announcementId: uuid("announcement_id")
      .notNull()
      .references(() => announcements.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    content: varchar("content", { length: 1000 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("idx_announcement_comments_announcement_created").on(table.announcementId, table.createdAt)],
);

export type AnnouncementComment = typeof announcementComments.$inferSelect;
export type NewAnnouncementComment = typeof announcementComments.$inferInsert;
