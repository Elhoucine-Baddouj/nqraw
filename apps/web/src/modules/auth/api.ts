import type { AdminLoginInput, StudentLoginInput } from "@bac/shared";
import { apiClient } from "../../lib/api-client";

export interface StudentProfile {
  id: string;
  fullName: string;
  filiere: "SM" | "PC" | "SVT";
}

export interface AdminProfile {
  id: string;
  username: string;
}

export const authApi = {
  studentLogin: (input: StudentLoginInput) => apiClient.post<StudentProfile>("/auth/student/login", input),
  studentLogout: () => apiClient.post<void>("/auth/student/logout"),
  studentMe: () => apiClient.get<StudentProfile>("/auth/student/me"),

  adminLogin: (input: AdminLoginInput) => apiClient.post<AdminProfile>("/auth/admin/login", input),
  adminLogout: () => apiClient.post<void>("/auth/admin/logout"),
  adminMe: () => apiClient.get<AdminProfile>("/auth/admin/me"),
};
