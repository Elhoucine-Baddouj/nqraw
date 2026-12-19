import type { ContactMessageInput } from "@bac/shared";
import { apiClient } from "../../lib/api-client";

export const contactApi = {
  sendMessage: (input: ContactMessageInput) => apiClient.post<{ ok: true }>("/contact", input),
};
