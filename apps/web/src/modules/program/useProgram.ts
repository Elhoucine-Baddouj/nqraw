import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ApiError } from "../../lib/api-client";
import { programApi, type ProgramJobStatus } from "./api";

export function useProgramCatalogue(filiere: string | undefined) {
  return useQuery({
    queryKey: ["program", "catalogue", filiere],
    queryFn: () => programApi.getCatalogue(filiere!),
    enabled: Boolean(filiere),
    retry: false,
    staleTime: 60_000,
  });
}

export function useAdminProgramStatus(filiere: string) {
  return useQuery({
    queryKey: ["program", "admin-status", filiere],
    queryFn: () => programApi.getAdminStatus(filiere),
    staleTime: 10_000,
  });
}

const ACTIVE_JOB_STATES = new Set(["staging", "validating"]);

export function useAdminProgramJob(jobId: string | undefined) {
  return useQuery({
    queryKey: ["program", "job", jobId],
    queryFn: () => programApi.getJobStatus(jobId!),
    enabled: Boolean(jobId),
    refetchInterval: (query) => (query.state.data && ACTIVE_JOB_STATES.has(query.state.data.status) ? 1500 : false),
  });
}

export function useAdminProgramUpload(filiere: string) {
  const queryClient = useQueryClient();
  const [progress, setProgress] = useState(0);

  const mutation = useMutation({
    mutationFn: (file: File) => {
      setProgress(0);
      return programApi.uploadZip(filiere, file, setProgress);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["program", "admin-status", filiere] });
    },
  });

  return { ...mutation, progress };
}

export function useDeleteProgramVersion(filiere: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => programApi.deleteActiveVersion(filiere),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["program", "admin-status", filiere] });
    },
  });
}

export function useAdminProgramFilesUpload(filiere: string) {
  const queryClient = useQueryClient();
  const [progress, setProgress] = useState(0);

  const mutation = useMutation({
    mutationFn: ({ subject, folderCategory, files }: { subject: string; folderCategory: string | undefined; files: File[] }) => {
      setProgress(0);
      return programApi.uploadFiles(filiere, subject, folderCategory, files, setProgress);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["program", "admin-status", filiere] });
    },
  });

  return { ...mutation, progress };
}

export function describeProgramError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.body.error.code === "PROGRAM_NOT_PUBLISHED") {
      return "No program has been published for this filière yet.";
    }
    if (error.body.error.code === "ZIP_TOO_LARGE") {
      return "This ZIP is too large (limit: 200 MB compressed).";
    }
    if (error.body.error.code === "CONTENT_LENGTH_REQUIRED") {
      return "Upload failed: missing content length.";
    }
    if (error.body.error.code === "NO_FILES") {
      return "Choose at least one file.";
    }
    return error.body.error.message;
  }
  return "An unexpected error occurred.";
}

export function describeJobFailure(job: ProgramJobStatus | undefined): string | null {
  if (!job || job.status !== "failed") return null;
  return job.failureReason ?? "Publication failed for an unknown reason.";
}
