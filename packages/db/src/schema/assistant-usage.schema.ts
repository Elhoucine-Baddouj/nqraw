import { pgTable, uuid, date, integer, timestamp, unique } from "drizzle-orm/pg-core";
import { students } from "./students.schema";

/**
 * Compteur quotidien par élève — protège le quota gratuit partagé de l'API Gemini contre
 * un seul élève qui l'épuiserait pour tout le monde (cf. ASSISTANT_LIMITS.maxRequestsPerDay).
 */
export const assistantUsage = pgTable(
  "assistant_usage",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    usageDate: date("usage_date").notNull(),
    requestCount: integer("request_count").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique("uq_assistant_usage_student_date").on(table.studentId, table.usageDate)],
);

export type AssistantUsage = typeof assistantUsage.$inferSelect;
export type NewAssistantUsage = typeof assistantUsage.$inferInsert;
