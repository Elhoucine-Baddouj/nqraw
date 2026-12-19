import { useMutation } from "@tanstack/react-query";
import { ApiError } from "../../lib/api-client";
import { contactApi } from "./api";

export function useSendContactMessage() {
  return useMutation({ mutationFn: contactApi.sendMessage });
}

export function describeContactError(error: unknown): string {
  if (error instanceof ApiError) {
    return error.body.error.message;
  }
  return "An unexpected error occurred.";
}
