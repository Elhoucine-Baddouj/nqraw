import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Filiere } from "@bac/shared";
import { ApiError } from "../../../lib/api-client";
import { studentsApi, type StudentCreateInput, type StudentUpdateInput } from "./api";

function studentsQueryKey(params: { search?: string; filiere?: Filiere; page?: number }) {
  return ["admin", "students", params.search ?? "", params.filiere ?? "", params.page ?? 1] as const;
}

export function useAdminStudents(params: { search?: string; filiere?: Filiere; page?: number }) {
  return useQuery({
    queryKey: studentsQueryKey(params),
    queryFn: () => studentsApi.list(params),
    staleTime: 10_000,
  });
}

function useInvalidateStudents() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["admin", "students"] });
}

export function useCreateStudent() {
  const invalidate = useInvalidateStudents();
  return useMutation({
    mutationFn: (input: StudentCreateInput) => studentsApi.create(input),
    onSuccess: () => invalidate(),
  });
}

export function useUpdateStudent() {
  const invalidate = useInvalidateStudents();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: StudentUpdateInput }) => studentsApi.update(id, input),
    onSuccess: () => invalidate(),
  });
}

export function useChangeStudentPassword() {
  return useMutation({
    mutationFn: ({ id, newPassword }: { id: string; newPassword: string }) =>
      studentsApi.changePassword(id, newPassword),
  });
}

export function useDeleteStudent() {
  const invalidate = useInvalidateStudents();
  return useMutation({
    mutationFn: (id: string) => studentsApi.remove(id),
    onSuccess: () => invalidate(),
  });
}

export function describeStudentError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.body.error.code === "USERNAME_TAKEN") return "This username is already taken.";
    if (error.body.error.code === "GMAIL_TAKEN") return "This Gmail address is already used by another account.";
    if (error.body.error.code === "STUDENT_NOT_FOUND") return "This student no longer exists.";
    if (error.body.error.code === "VALIDATION_ERROR") {
      return error.body.error.details?.map((d) => d.issue).join(" ") || error.body.error.message;
    }
    return error.body.error.message;
  }
  return "An unexpected error occurred.";
}
