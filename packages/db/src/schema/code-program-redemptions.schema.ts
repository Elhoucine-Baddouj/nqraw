import { pgTable, uuid, timestamp, unique, index } from "drizzle-orm/pg-core";
import { codePrograms } from "./code-programs.schema";
import { students } from "./students.schema";

/** Trace qu'un élève a déverrouillé un code programme (pour l'admin : qui a utilisé quel code). */
export const codeProgramRedemptions = pgTable(
  "code_program_redemptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    codeProgramId: uuid("code_program_id")
      .notNull()
      .references(() => codePrograms.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    firstRedeemedAt: timestamp("first_redeemed_at", { withTimezone: true }).notNull().defaultNow(),
    lastRedeemedAt: timestamp("last_redeemed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("uq_code_program_redemptions_code_student").on(table.codeProgramId, table.studentId),
    index("idx_code_program_redemptions_code").on(table.codeProgramId),
  ],
);

export type CodeProgramRedemption = typeof codeProgramRedemptions.$inferSelect;
export type NewCodeProgramRedemption = typeof codeProgramRedemptions.$inferInsert;
