import type {
  AdminLoginInput,
  StudentCreateInput,
  StudentForgotPasswordInput,
  StudentGoogleCompleteSignupInput,
  StudentLoginInput,
  StudentResetPasswordInput,
} from "@bac/shared";
import { apiClient } from "../../lib/api-client";

export interface StudentProfile {
  id: string;
  fullName: string;
  filiere: "SM" | "PC" | "SVT";
}

export interface ForgotPasswordResponse {
  message: string;
  devResetUrl?: string;
}

export interface AdminProfile {
  id: string;
  username: string;
}

export const authApi = {
  studentLogin: (input: StudentLoginInput) => apiClient.post<StudentProfile>("/auth/student/login", input),
  studentSignup: (input: StudentCreateInput) => apiClient.post<StudentProfile>("/auth/student/signup", input),
  studentLogout: () => apiClient.post<void>("/auth/student/logout"),
  studentMe: () => apiClient.get<StudentProfile>("/auth/student/me"),
  studentGoogleCompleteSignup: (input: StudentGoogleCompleteSignupInput) =>
    apiClient.post<StudentProfile>("/auth/student/google/complete-signup", input),
  studentForgotPassword: (input: StudentForgotPasswordInput) =>
    apiClient.post<ForgotPasswordResponse>("/auth/student/password/forgot", input),
  studentResetPassword: (input: StudentResetPasswordInput) =>
    apiClient.post<{ ok: true }>("/auth/student/password/reset", input),

  adminLogin: (input: AdminLoginInput) => apiClient.post<AdminProfile>("/auth/admin/login", input),
  adminLogout: () => apiClient.post<void>("/auth/admin/logout"),
  adminMe: () => apiClient.get<AdminProfile>("/auth/admin/me"),
};
