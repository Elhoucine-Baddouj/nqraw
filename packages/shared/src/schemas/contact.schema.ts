import { z } from "zod";

export const contactMessageSchema = z.object({
  subject: z.string().trim().min(1, "Subject is required").max(150, "Subject is too long"),
  message: z.string().trim().min(1, "Message is required").max(4_000, "Message is too long"),
});
export type ContactMessageInput = z.infer<typeof contactMessageSchema>;
