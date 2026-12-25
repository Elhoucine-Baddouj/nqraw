import { z } from "zod";

export const codeProgramCodeSchema = z
  .string()
  .trim()
  .min(3, "Code is too short")
  .max(32, "Code is too long")
  .regex(/^[A-Za-z0-9-]+$/, "Code can only contain letters, numbers and hyphens")
  .transform((value) => value.toUpperCase());

export const codeProgramCreateSchema = z.object({
  code: codeProgramCodeSchema,
  label: z.string().trim().min(1, "Label is required").max(150, "Label is too long"),
  teacherName: z.string().trim().min(1, "Teacher name is required").max(150, "Teacher name is too long"),
  teacherEmail: z.string().trim().email("Invalid email").max(255, "Email is too long"),
});
export type CodeProgramCreateInput = z.infer<typeof codeProgramCreateSchema>;

export const codeProgramUpdateSchema = z.object({
  code: codeProgramCodeSchema.optional(),
  label: z.string().trim().min(1, "Label is required").max(150, "Label is too long").optional(),
  teacherName: z.string().trim().min(1, "Teacher name is required").max(150, "Teacher name is too long").optional(),
  teacherEmail: z.string().trim().email("Invalid email").max(255, "Email is too long").optional(),
});
export type CodeProgramUpdateInput = z.infer<typeof codeProgramUpdateSchema>;
