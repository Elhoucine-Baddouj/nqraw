import { useMutation } from "@tanstack/react-query";
import { ApiError } from "../../lib/api-client";
import i18n from "../../lib/i18n";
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
    if (code === "ASSISTANT_NOT_CONFIGURED") return i18n.t("assistant.errors.notConfigured");
    if (code === "ASSISTANT_UPSTREAM_ERROR") return i18n.t("assistant.errors.upstreamError");
    if (code === "ASSISTANT_INVALID_RESPONSE") return i18n.t("assistant.errors.invalidResponse");
    return error.body.error.message;
  }
  return i18n.t("assistant.errors.unexpected");
}
