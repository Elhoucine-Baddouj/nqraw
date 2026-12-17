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
    onSuccess: (result) => {
      if (!("pendingVerification" in result)) {
        queryClient.setQueryData(["auth", "student", "me"], result);
      }
    },
  });
}

export function useStudentSignup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.studentSignup,
    onSuccess: (result) => {
      if (!("pendingVerification" in result)) {
        queryClient.setQueryData(["auth", "student", "me"], result);
      }
    },
  });
}

export function useStudentGoogleCompleteSignup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.studentGoogleCompleteSignup,
    onSuccess: (profile) => {
      queryClient.setQueryData(["auth", "student", "me"], profile);
    },
  });
}

export function useStudentForgotPassword() {
  return useMutation({ mutationFn: authApi.studentForgotPassword });
}

export function useStudentResetPassword() {
  return useMutation({ mutationFn: authApi.studentResetPassword });
}

export function useStudentVerifyEmailCode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.studentVerifyEmailCode,
    onSuccess: (profile) => {
      queryClient.setQueryData(["auth", "student", "me"], profile);
    },
  });
}

export function useStudentResendVerificationCode() {
  return useMutation({ mutationFn: authApi.studentResendVerificationCode });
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

export function useAdminLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.adminLogout,
    onSuccess: () => {
      queryClient.setQueryData(["auth", "admin", "me"], null);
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
    if (error.body.error.code === "USERNAME_TAKEN") {
      return "This username is already taken.";
    }
    if (error.body.error.code === "PENDING_SIGNUP_EXPIRED") {
      return "This sign-up link expired. Please try Google sign-in again.";
    }
    if (error.body.error.code === "GMAIL_TAKEN") {
      return "This Gmail address is already used by another account.";
    }
    if (error.body.error.code === "RESET_TOKEN_INVALID") {
      return "This reset link is invalid or has expired. Please request a new one.";
    }
    if (error.body.error.code === "VERIFY_TOKEN_INVALID") {
      return "Your verification session expired. Please sign up or log in again.";
    }
    if (error.body.error.code === "VERIFY_CODE_EXPIRED") {
      return "This code has expired. Please request a new one.";
    }
    if (error.body.error.code === "VERIFY_TOO_MANY_ATTEMPTS") {
      return "Too many incorrect attempts. Please request a new code.";
    }
    if (error.body.error.code === "VERIFY_CODE_INCORRECT") {
      return "Incorrect code. Please try again.";
    }
    return error.body.error.message;
  }
  return "An unexpected error occurred.";
}

export function describeGoogleError(code: string | null): string | null {
  switch (code) {
    case "invalid_state":
      return "The Google sign-in request expired or was tampered with. Please try again.";
    case "admin_session_active":
      return "An admin session is active in this browser. Sign out of it first.";
    case "exchange_failed":
      return "Google sign-in failed. Please try again.";
    default:
      return null;
  }
}
