import { pgTable, uuid, varchar, timestamp } from "drizzle-orm/pg-core";

/** Programme débloqué par un code saisi par l'élève (cf. Program, mais hors fil d'une filière). */
export const codePrograms = pgTable("code_programs", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: varchar("code", { length: 32 }).notNull().unique(),
  label: varchar("label", { length: 150 }).notNull(),
  teacherName: varchar("teacher_name", { length: 150 }),
  teacherEmail: varchar("teacher_email", { length: 255 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CodeProgram = typeof codePrograms.$inferSelect;
export type NewCodeProgram = typeof codePrograms.$inferInsert;
