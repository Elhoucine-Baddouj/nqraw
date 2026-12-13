import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "../../lib/api-client";
import { newsApi } from "./api";

export function useNewsFeed() {
  return useQuery({
    queryKey: ["news", "feed"],
    queryFn: newsApi.getFeed,
    staleTime: 30_000,
    refetchInterval: 30_000,
  });
}

export function useAdminAnnouncements(page: number) {
  return useQuery({
    queryKey: ["news", "admin-announcements", page],
    queryFn: () => newsApi.listAnnouncements(page),
    staleTime: 10_000,
  });
}

export function useAdminPdfLibrary(page: number) {
  return useQuery({
    queryKey: ["news", "admin-pdf-library", page],
    queryFn: () => newsApi.listPdfLibrary(page),
    staleTime: 10_000,
  });
}

function useInvalidateNews() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["news"] });
  };
}

export function useCreateAnnouncement() {
  const invalidate = useInvalidateNews();
  return useMutation({
    mutationFn: newsApi.createAnnouncement,
    onSuccess: () => invalidate(),
  });
}

export function useUpdateAnnouncement() {
  const invalidate = useInvalidateNews();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: { title?: string; message?: string } }) =>
      newsApi.updateAnnouncement(id, input),
    onSuccess: () => invalidate(),
  });
}

export function useDeleteAnnouncement() {
  const invalidate = useInvalidateNews();
  return useMutation({
    mutationFn: (id: string) => newsApi.deleteAnnouncement(id),
    onSuccess: () => invalidate(),
  });
}

export function useCreatePdfLibraryItem() {
  const invalidate = useInvalidateNews();
  return useMutation({
    mutationFn: newsApi.createPdfLibraryItem,
    onSuccess: () => invalidate(),
  });
}

export function useUpdatePdfLibraryItem() {
  const invalidate = useInvalidateNews();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: { title?: string; description?: string } }) =>
      newsApi.updatePdfLibraryItem(id, input),
    onSuccess: () => invalidate(),
  });
}

export function useDeletePdfLibraryItem() {
  const invalidate = useInvalidateNews();
  return useMutation({
    mutationFn: (id: string) => newsApi.deletePdfLibraryItem(id),
    onSuccess: () => invalidate(),
  });
}

export function describeNewsError(error: unknown): string {
  if (error instanceof ApiError) {
    const code = error.body.error.code;
    if (code === "UNSUPPORTED_FILE_TYPE") return "Unsupported file type.";
    if (code === "FILE_TOO_LARGE") return "This file is too large.";
    if (code === "FILE_REQUIRED") return "Choose a PDF file first.";
    return error.body.error.message;
  }
  return "An unexpected error occurred.";
}
