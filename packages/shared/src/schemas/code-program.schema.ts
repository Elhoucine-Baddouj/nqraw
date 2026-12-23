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
});
export type CodeProgramCreateInput = z.infer<typeof codeProgramCreateSchema>;
