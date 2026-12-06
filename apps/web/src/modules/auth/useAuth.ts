import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "../../lib/api-client";
import { authApi } from "./api";

export function useStudentMe() {
  return useQuery({
    queryKey: ["auth", "student", "me"],
    queryFn: authApi.studentMe,
    retry: false,
    staleTime: 60_000,
  });
}

export function useStudentLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.studentLogin,
    onSuccess: (profile) => {
      queryClient.setQueryData(["auth", "student", "me"], profile);
    },
  });
}

export function useStudentLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.studentLogout,
    onSuccess: () => {
      queryClient.setQueryData(["auth", "student", "me"], null);
    },
  });
}

export function useAdminMe() {
  return useQuery({
    queryKey: ["auth", "admin", "me"],
    queryFn: authApi.adminMe,
    retry: false,
    staleTime: 60_000,
  });
}

export function useAdminLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.adminLogin,
    onSuccess: (profile) => {
      queryClient.setQueryData(["auth", "admin", "me"], profile);
    },
  });
}

export function describeAuthError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.body.error.code === "ADMIN_SESSION_ACTIVE") {
      return "An admin session is already active in this browser. Sign out of it first.";
    }
    if (error.body.error.code === "STUDENT_SESSION_ACTIVE") {
      return "A student session is already active in this browser. Sign out of it first.";
    }
    if (error.body.error.code === "INVALID_CREDENTIALS") {
      return "Invalid username or password.";
    }
    return error.body.error.message;
  }
  return "An unexpected error occurred.";
}
