import { apiClient } from "../../../lib/api-client";
import type { Filiere } from "@bac/shared";

export interface AdminStudent {
  id: string;
  fullName: string;
  phoneNumber: string;
  gmail: string;
  username: string;
  filiere: Filiere;
  authProvider: "local" | "google";
}

export interface StudentCreateInput {
  fullName: string;
  phoneNumber: string;
  gmail: string;
  username: string;
  filiere: Filiere;
  password: string;
}

export interface StudentUpdateInput {
  fullName?: string;
  phoneNumber?: string;
  gmail?: string;
  username?: string;
  filiere?: Filiere;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

function buildQuery(params: { search?: string; filiere?: Filiere; page?: number }): string {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.filiere) query.set("filiere", params.filiere);
  if (params.page) query.set("page", String(params.page));
  const str = query.toString();
  return str ? `?${str}` : "";
}

export const studentsApi = {
  list: (params: { search?: string; filiere?: Filiere; page?: number }) =>
    apiClient.get<Page<AdminStudent>>(`/admin/students${buildQuery(params)}`),
  create: (input: StudentCreateInput) => apiClient.post<AdminStudent>("/admin/students", input),
  update: (id: string, input: StudentUpdateInput) => apiClient.patch<AdminStudent>(`/admin/students/${id}`, input),
  changePassword: (id: string, newPassword: string) =>
    apiClient.post<{ ok: true }>(`/admin/students/${id}/password`, { newPassword }),
  remove: (id: string) => apiClient.delete<void>(`/admin/students/${id}`),
};
