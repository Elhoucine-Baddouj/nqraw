import { HttpException, HttpStatus, Inject, Injectable } from "@nestjs/common";
import { and, eq, sql } from "drizzle-orm";
import { assistantUsage, type Database } from "@bac/db";
import { ASSISTANT_LIMITS, assistantQcmResponseSchema, type AssistantQcmQuestion } from "@bac/shared";
import { DATABASE_CONNECTION } from "../../database/database.module";
import { GeminiClient } from "./gemini.client";

const ASK_SYSTEM_INSTRUCTION =
  "You are the study assistant inside NQraw, a workspace for Moroccan students preparing the Baccalauréat " +
  "(filières SM, PC, SVT). Answer the student's question clearly and accurately, reply in the same language " +
  "the question was asked in (French, Arabic, or English), and keep explanations concise but complete enough " +
  "to actually help them understand — use short paragraphs or bullet points for multi-step explanations. " +
  "If the question is ambiguous or outside a BAC study context, say so briefly rather than guessing.";

const QCM_SYSTEM_INSTRUCTION =
  "You are a quiz generator for Moroccan Baccalauréat students (filières SM, PC, SVT). Given a passage of " +
  "study material, generate multiple-choice questions that test real understanding of the material, not trivia. " +
  "Each question must have exactly 4 options with exactly one correct answer, and a short explanation of why " +
  "the correct answer is right. Reply in the same language as the source text.";

const QCM_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    questions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          question: { type: "STRING" },
          options: { type: "ARRAY", items: { type: "STRING" } },
          correctIndex: { type: "INTEGER" },
          explanation: { type: "STRING" },
        },
        required: ["question", "options", "correctIndex", "explanation"],
      },
    },
  },
  required: ["questions"],
};

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

@Injectable()
export class AssistantService {
  constructor(
    @Inject(DATABASE_CONNECTION) private readonly db: Database,
    private readonly gemini: GeminiClient,
  ) {}

  /** Incrémente le compteur du jour et refuse au-delà du quota — protège l'API gratuite partagée. */
  private async consumeDailyQuota(studentId: string): Promise<number> {
    const usageDate = todayIsoDate();

    const [existing] = await this.db
      .select()
      .from(assistantUsage)
      .where(and(eq(assistantUsage.studentId, studentId), eq(assistantUsage.usageDate, usageDate)))
      .limit(1);

    if (existing && existing.requestCount >= ASSISTANT_LIMITS.maxRequestsPerDay) {
      throw new HttpException(
        {
          error: {
            code: "ASSISTANT_DAILY_LIMIT_REACHED",
            message: `You've reached today's limit of ${ASSISTANT_LIMITS.maxRequestsPerDay} assistant requests. Try again tomorrow.`,
          },
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    await this.db
      .insert(assistantUsage)
      .values({ studentId, usageDate, requestCount: 1 })
      .onConflictDoUpdate({
        target: [assistantUsage.studentId, assistantUsage.usageDate],
        set: { requestCount: sql`${assistantUsage.requestCount} + 1`, updatedAt: new Date() },
      });

    const newCount = (existing?.requestCount ?? 0) + 1;
    return Math.max(0, ASSISTANT_LIMITS.maxRequestsPerDay - newCount);
  }

  async ask(studentId: string, question: string): Promise<{ answer: string; remainingToday: number }> {
    const remainingToday = await this.consumeDailyQuota(studentId);
    const answer = await this.gemini.generateText({
      systemInstruction: ASK_SYSTEM_INSTRUCTION,
      prompt: question,
    });
    return { answer, remainingToday };
  }

  async generateQcm(
    studentId: string,
    sourceText: string,
    questionCount: number,
  ): Promise<{ questions: AssistantQcmQuestion[]; remainingToday: number }> {
    const remainingToday = await this.consumeDailyQuota(studentId);
    const raw = await this.gemini.generateText({
      systemInstruction: QCM_SYSTEM_INSTRUCTION,
      prompt: `Generate exactly ${questionCount} multiple-choice questions from this material:\n\n${sourceText}`,
      responseSchema: QCM_RESPONSE_SCHEMA,
    });

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new HttpException(
        { error: { code: "ASSISTANT_INVALID_RESPONSE", message: "The assistant returned an unreadable quiz. Please try again." } },
        HttpStatus.BAD_GATEWAY,
      );
    }

    const result = assistantQcmResponseSchema.safeParse(parsed);
    if (!result.success) {
      throw new HttpException(
        { error: { code: "ASSISTANT_INVALID_RESPONSE", message: "The assistant returned an unreadable quiz. Please try again." } },
        HttpStatus.BAD_GATEWAY,
      );
    }

    return { questions: result.data.questions, remainingToday };
  }
}
