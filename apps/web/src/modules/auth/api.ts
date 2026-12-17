import type {
  AdminLoginInput,
  StudentCreateInput,
  StudentForgotPasswordInput,
  StudentGoogleCompleteSignupInput,
  StudentLoginInput,
  StudentResendVerificationCodeInput,
  StudentResetPasswordInput,
  StudentVerifyEmailCodeInput,
} from "@bac/shared";
import { apiClient } from "../../lib/api-client";

export interface StudentProfile {
  id: string;
  fullName: string;
  filiere: "SM" | "PC" | "SVT";
  emailVerified: boolean;
}

/** Réponse de login/signup tant que l'e-mail n'est pas vérifié : aucun cookie de session n'est posé. */
export interface PendingVerificationResponse {
  pendingVerification: true;
  pendingToken: string;
  gmail: string;
  devCode?: string;
}

export type StudentAuthResponse = StudentProfile | PendingVerificationResponse;

export interface ForgotPasswordResponse {
  message: string;
  devResetUrl?: string;
}

export interface ResendCodeResponse {
  ok: true;
  alreadyVerified: boolean;
  devCode?: string;
}

export interface AdminProfile {
  id: string;
  username: string;
}

export const authApi = {
  studentLogin: (input: StudentLoginInput) => apiClient.post<StudentAuthResponse>("/auth/student/login", input),
  studentSignup: (input: StudentCreateInput) => apiClient.post<StudentAuthResponse>("/auth/student/signup", input),
  studentLogout: () => apiClient.post<void>("/auth/student/logout"),
  studentMe: () => apiClient.get<StudentProfile>("/auth/student/me"),
  studentGoogleCompleteSignup: (input: StudentGoogleCompleteSignupInput) =>
    apiClient.post<StudentProfile>("/auth/student/google/complete-signup", input),
  studentForgotPassword: (input: StudentForgotPasswordInput) =>
    apiClient.post<ForgotPasswordResponse>("/auth/student/password/forgot", input),
  studentResetPassword: (input: StudentResetPasswordInput) =>
    apiClient.post<{ ok: true }>("/auth/student/password/reset", input),
  studentVerifyEmailCode: (input: StudentVerifyEmailCodeInput) =>
    apiClient.post<StudentProfile>("/auth/student/email/verify-code", input),
  studentResendVerificationCode: (input: StudentResendVerificationCodeInput) =>
    apiClient.post<ResendCodeResponse>("/auth/student/email/resend-code", input),

  adminLogin: (input: AdminLoginInput) => apiClient.post<AdminProfile>("/auth/admin/login", input),
  adminLogout: () => apiClient.post<void>("/auth/admin/logout"),
  adminMe: () => apiClient.get<AdminProfile>("/auth/admin/me"),
};
