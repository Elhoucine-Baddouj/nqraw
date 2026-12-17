import { z } from "zod";
import { gmailSchema } from "./student.schema";

export const studentLoginSchema = z.object({
  gmail: gmailSchema,
  password: z.string().min(1, "Password is required"),
});
export type StudentLoginInput = z.infer<typeof studentLoginSchema>;

export const adminLoginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});
export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
