import { pgTable, uuid, varchar, integer, timestamp } from "drizzle-orm/pg-core";
import { filiereEnum, studentAuthProviderEnum } from "./enums";

export const students = pgTable("students", {
  id: uuid("id").defaultRandom().primaryKey(),
  fullName: varchar("full_name", { length: 120 }).notNull(),
  phoneNumber: varchar("phone_number", { length: 32 }).notNull(),
  gmail: varchar("gmail", { length: 255 }).notNull(),
  username: varchar("username", { length: 32 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }),
  authProvider: studentAuthProviderEnum("auth_provider").notNull().default("local"),
  googleSub: varchar("google_sub", { length: 255 }).unique(),
  filiere: filiereEnum("filiere").notNull(),
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
  emailVerificationCode: varchar("email_verification_code", { length: 6 }),
  emailVerificationCodeExpiresAt: timestamp("email_verification_code_expires_at", { withTimezone: true }),
  emailVerificationAttempts: integer("email_verification_attempts").notNull().default(0),
  sessionVersion: integer("session_version").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Student = typeof students.$inferSelect;
export type NewStudent = typeof students.$inferInsert;
