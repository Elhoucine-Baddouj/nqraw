import { z } from "zod";

export const assistantAskSchema = z.object({
  question: z.string().trim().min(1, "Question is required").max(2_000),
});
export type AssistantAskInput = z.infer<typeof assistantAskSchema>;

export const assistantQcmSchema = z.object({
  sourceText: z.string().trim().min(1, "Source text is required").max(20_000),
  questionCount: z.coerce.number().int().min(1).max(10).default(5),
});
export type AssistantQcmInput = z.infer<typeof assistantQcmSchema>;

export const assistantQcmQuestionSchema = z.object({
  question: z.string(),
  options: z.array(z.string()).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string(),
});
export type AssistantQcmQuestion = z.infer<typeof assistantQcmQuestionSchema>;

export const assistantQcmResponseSchema = z.object({
  questions: z.array(assistantQcmQuestionSchema).min(1),
});
