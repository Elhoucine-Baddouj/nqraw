import type { AssistantQcmQuestion } from "@bac/shared";
import { apiClient } from "../../lib/api-client";

export interface AssistantAskResponse {
  answer: string;
  remainingToday: number;
}

export interface AssistantQcmResponse {
  questions: AssistantQcmQuestion[];
  remainingToday: number;
}

export const assistantApi = {
  ask: (question: string) => apiClient.post<AssistantAskResponse>("/assistant/ask", { question }),
  generateQcm: (sourceText: string, questionCount: number) =>
    apiClient.post<AssistantQcmResponse>("/assistant/qcm", { sourceText, questionCount }),
};
