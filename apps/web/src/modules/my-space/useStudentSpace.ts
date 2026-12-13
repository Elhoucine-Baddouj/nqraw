import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "../../lib/api-client";
import { studentSpaceApi } from "./api";

function contentsQueryKey(folderId: string | null) {
  return ["my-space", "contents", folderId ?? "root"] as const;
}

export function useStudentSpaceContents(folderId: string | null) {
  return useQuery({
    queryKey: contentsQueryKey(folderId),
    queryFn: () => studentSpaceApi.listContents(folderId),
    staleTime: 10_000,
  });
}

function useInvalidateContents() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["my-space", "contents"] });
}

export function useCreateFolder() {
  const invalidate = useInvalidateContents();
  return useMutation({
    mutationFn: ({ name, parentFolderId }: { name: string; parentFolderId: string | null }) =>
      studentSpaceApi.createFolder(name, parentFolderId),
    onSuccess: () => invalidate(),
  });
}

export function useDeleteFolder() {
  const invalidate = useInvalidateContents();
  return useMutation({
    mutationFn: (id: string) => studentSpaceApi.deleteFolder(id),
    onSuccess: () => invalidate(),
  });
}

export function useUploadFiles() {
  const invalidate = useInvalidateContents();
  return useMutation({
    mutationFn: ({ folderId, files }: { folderId: string | null; files: File[] }) =>
      studentSpaceApi.uploadFiles(folderId, files),
    onSuccess: () => invalidate(),
  });
}

export function useDeleteFile() {
  const invalidate = useInvalidateContents();
  return useMutation({
    mutationFn: (id: string) => studentSpaceApi.deleteFile(id),
    onSuccess: () => invalidate(),
  });
}

export function describeStudentSpaceError(error: unknown): string {
  if (error instanceof ApiError) {
    const code = error.body.error.code;
    if (code === "FOLDER_NAME_TAKEN") return "A folder with that name already exists here.";
    if (code === "FOLDER_TOO_DEEP") return "Folders can only be nested so deep.";
    if (code === "FOLDER_LIMIT_REACHED") return "You've reached the maximum number of folders.";
    if (code === "FILE_LIMIT_REACHED") return "You've reached the maximum number of files.";
    if (code === "STORAGE_LIMIT_REACHED") return "This would exceed your My Space storage limit.";
    if (code === "UNSUPPORTED_FILE_TYPE") return "Only PDF and common image files are supported.";
    if (code === "FILE_TOO_LARGE") return "This file is too large.";
    return error.body.error.message;
  }
  return "An unexpected error occurred.";
}
