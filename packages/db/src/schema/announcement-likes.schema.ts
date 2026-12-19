import { pgTable, uuid, timestamp, unique, index } from "drizzle-orm/pg-core";
import { announcements } from "./announcements.schema";
import { students } from "./students.schema";

export const announcementLikes = pgTable(
  "announcement_likes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    announcementId: uuid("announcement_id")
      .notNull()
      .references(() => announcements.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("uq_announcement_likes_announcement_student").on(table.announcementId, table.studentId),
    index("idx_announcement_likes_announcement").on(table.announcementId),
  ],
);

export type AnnouncementLike = typeof announcementLikes.$inferSelect;
export type NewAnnouncementLike = typeof announcementLikes.$inferInsert;
