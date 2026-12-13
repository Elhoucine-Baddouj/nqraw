import { useMutation } from "@tanstack/react-query";
import { ApiError } from "../../lib/api-client";
import { assistantApi } from "./api";

export function useAskAssistant() {
  return useMutation({
    mutationFn: (question: string) => assistantApi.ask(question),
  });
}

export function useGenerateQcm() {
  return useMutation({
    mutationFn: ({ sourceText, questionCount }: { sourceText: string; questionCount: number }) =>
      assistantApi.generateQcm(sourceText, questionCount),
  });
}

export function describeAssistantError(error: unknown): string {
  if (error instanceof ApiError) {
    const code = error.body.error.code;
    if (code === "ASSISTANT_DAILY_LIMIT_REACHED") return error.body.error.message;
    if (code === "ASSISTANT_NOT_CONFIGURED") return "The AI assistant isn't set up yet — ask an admin to configure it.";
    if (code === "ASSISTANT_UPSTREAM_ERROR") return "The assistant is temporarily unavailable. Please try again shortly.";
    if (code === "ASSISTANT_INVALID_RESPONSE") return "Couldn't generate a usable quiz from that text. Try shortening or rephrasing it.";
    return error.body.error.message;
  }
  return "An unexpected error occurred.";
}
