import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { PROGRAM_CATEGORIES } from "../../shared/program";
import { listStudents } from "../db";
import {
  createManagedStudent,
  deleteManagedStudent,
  resetManagedStudentPassword,
  StudentUsernameConflictError,
  updateManagedStudent,
} from "../studentService";
import { adminProcedure, router, studentProcedure } from "../_core/trpc";

const filiereSchema = z.enum(PROGRAM_CATEGORIES);
const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username must be at least 3 characters.")
  .max(32, "Username must be at most 32 characters.")
  .regex(/^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?$/, "Use letters, numbers, dots, underscores, or hyphens; start and end with a letter or number.");
const fullNameSchema = z.string().trim().min(1).max(160);
const emailSchema = z
  .string()
  .trim()
  .max(254)
  .email()
  .regex(/^[^\s@]+@gmail\.com$/i, "Enter a valid @gmail.com address.")
  .transform(value => value.toLowerCase());
const phoneNumberSchema = z
  .string()
  .trim()
  .min(8)
  .max(24)
  .transform(value => {
    const compact = value.replace(/[\s().-]/g, "");
    if (/^0[5-7]\d{8}$/.test(compact)) return `+212${compact.slice(1)}`;
    if (compact.startsWith("00")) return `+${compact.slice(2)}`;
    return compact;
  })
  .pipe(z.string().regex(/^\+[1-9]\d{7,14}$/, "Enter a phone number in international format or a Moroccan local number."));
const newPasswordSchema = z.string().min(12, "Password must be at least 12 characters.").max(128);
const studentIdSchema = z.number().int().positive();

function studentResponse(student: Awaited<ReturnType<typeof listStudents>>[number]) {
  return { ...student, role: "student" as const };
}

function mapStudentWriteError(error: unknown, fallbackMessage: string): never {
  if (error instanceof StudentUsernameConflictError) {
    throw new TRPCError({ code: "CONFLICT", message: "That username is already in use." });
  }
  throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: fallbackMessage });
}

export const studentsRouter = router({
  /** Student identity comes only from the signed student session; no client-supplied student ID. */
  me: studentProcedure.query(({ ctx }) => ({
    id: ctx.student.id,
    username: ctx.student.username,
    fullName: ctx.student.fullName,
    email: ctx.student.email,
    phoneNumber: ctx.student.phoneNumber,
    filiere: ctx.student.filiere,
    role: "student" as const,
  })),

  list: adminProcedure
    .input(z.object({
      search: z.string().trim().max(100).optional(),
      filiere: filiereSchema.optional(),
    }).strict().optional())
    .query(async ({ input }) => (await listStudents(input ?? {})).map(studentResponse)),

  create: adminProcedure
    .input(z.object({
      username: usernameSchema,
      password: newPasswordSchema,
      fullName: fullNameSchema,
      email: emailSchema,
      phoneNumber: phoneNumberSchema,
      filiere: filiereSchema,
    }).strict())
    .mutation(async ({ input }) => {
      try {
        const student = await createManagedStudent(input);
        return { student: studentResponse(student) };
      } catch (error) {
        return mapStudentWriteError(error, "Student account could not be created.");
      }
    }),

  update: adminProcedure
    .input(z.object({
      id: studentIdSchema,
      username: usernameSchema.optional(),
      fullName: fullNameSchema.optional(),
      email: emailSchema.optional(),
      phoneNumber: phoneNumberSchema.optional(),
      filiere: filiereSchema.optional(),
    }).strict().refine(input =>
      input.username !== undefined ||
      input.fullName !== undefined ||
      input.email !== undefined ||
      input.phoneNumber !== undefined ||
      input.filiere !== undefined,
    { message: "Provide at least one profile field to update." }))
    .mutation(async ({ input }) => {
      const { id, ...patch } = input;
      try {
        const student = await updateManagedStudent({ id, ...patch });
        if (!student) throw new TRPCError({ code: "NOT_FOUND", message: "Student not found." });
        return { student: studentResponse(student) };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        return mapStudentWriteError(error, "Student account could not be updated.");
      }
    }),

  changePassword: adminProcedure
    .input(z.object({ id: studentIdSchema, password: newPasswordSchema }).strict())
    .mutation(async ({ input }) => {
      try {
        const changed = await resetManagedStudentPassword(input.id, input.password);
        if (!changed) throw new TRPCError({ code: "NOT_FOUND", message: "Student not found." });
        return { success: true as const };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Student password could not be changed." });
      }
    }),

  delete: adminProcedure
    .input(z.object({ id: studentIdSchema }).strict())
    .mutation(async ({ input }) => {
      try {
        const deleted = await deleteManagedStudent(input.id);
        if (!deleted) throw new TRPCError({ code: "NOT_FOUND", message: "Student not found." });
        return { success: true as const };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Student account could not be deleted." });
      }
    }),
});
