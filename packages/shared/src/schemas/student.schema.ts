import { z } from "zod";
import { FILIERES } from "../constants/filiere";

/**
 * Règle de référence du cahier des charges : 3-32 caractères, alphanumérique + ".-_",
 * sans ponctuation en première ou dernière position.
 */
export const usernameSchema = z
  .string()
  .min(3, "Username must be at least 3 characters")
  .max(32, "Username must be at most 32 characters")
  .regex(
    /^[A-Za-z0-9][A-Za-z0-9._-]{1,30}[A-Za-z0-9]$/,
    "Username must be alphanumeric (with . - _ allowed inside) and cannot start or end with punctuation",
  );

export const gmailSchema = z
  .string()
  .email("Invalid email")
  .refine((value) => value.toLowerCase().endsWith("@gmail.com"), {
    message: "Only @gmail.com addresses are accepted",
  });

/** Mot de passe >= 12 caractères, exigé à la création et à la réinitialisation. */
export const studentPasswordSchema = z.string().min(12, "Password must be at least 12 characters");

export const studentCreateSchema = z.object({
  fullName: z.string().min(1, "Full name is required").max(120),
  phoneNumber: z.string().min(1, "Phone number is required").max(32),
  gmail: gmailSchema,
  username: usernameSchema,
  filiere: z.enum(FILIERES),
  password: studentPasswordSchema,
});
export type StudentCreateInput = z.infer<typeof studentCreateSchema>;

export const studentUpdateSchema = z.object({
  fullName: z.string().min(1).max(120).optional(),
  phoneNumber: z.string().min(1).max(32).optional(),
  gmail: gmailSchema.optional(),
  filiere: z.enum(FILIERES).optional(),
});
export type StudentUpdateInput = z.infer<typeof studentUpdateSchema>;

export const studentPasswordResetSchema = z.object({
  newPassword: studentPasswordSchema,
});
export type StudentPasswordResetInput = z.infer<typeof studentPasswordResetSchema>;
