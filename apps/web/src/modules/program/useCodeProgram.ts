import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ApiError } from "../../lib/api-client";
import { codeProgramApi, type CodeProgramCreatePayload, type CodeProgramUpdatePayload } from "./codeProgramApi";

/** Requête (pas une mutation) gardée en cache par react-query sous sa clé `code` : elle survit à
 * un changement de page et se rafraîchit automatiquement (remontage, refocus, staleTime écoulé),
 * donc pas besoin de re-rentrer le code à chaque fois ni de rater une mise à jour du programme. */
export function useCodeProgramCatalogue(code: string | null) {
  return useQuery({
    queryKey: ["code-programs", "catalogue", code],
    queryFn: () => codeProgramApi.redeem(code!),
    enabled: Boolean(code),
    retry: false,
    staleTime: 60_000,
  });
}

export function useAdminCodePrograms() {
  return useQuery({
    queryKey: ["code-programs", "admin-list"],
    queryFn: () => codeProgramApi.listAdmin(),
    staleTime: 10_000,
  });
}

export function useCreateCodeProgram() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CodeProgramCreatePayload) => codeProgramApi.create(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["code-programs", "admin-list"] });
    },
  });
}

export function useUpdateCodeProgram() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ codeProgramId, patch }: { codeProgramId: string; patch: CodeProgramUpdatePayload }) =>
      codeProgramApi.update(codeProgramId, patch),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["code-programs", "admin-list"] });
    },
  });
}

export function useDeleteCodeProgram() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (codeProgramId: string) => codeProgramApi.remove(codeProgramId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["code-programs", "admin-list"] });
    },
  });
}

export function useAdminCodeProgramStatus(codeProgramId: string | undefined) {
  return useQuery({
    queryKey: ["code-programs", "admin-status", codeProgramId],
    queryFn: () => codeProgramApi.getAdminStatus(codeProgramId!),
    enabled: Boolean(codeProgramId),
    staleTime: 10_000,
  });
}

export function useAdminCodeProgramRedeemers(codeProgramId: string | undefined) {
  return useQuery({
    queryKey: ["code-programs", "redeemers", codeProgramId],
    queryFn: () => codeProgramApi.getRedeemers(codeProgramId!),
    enabled: Boolean(codeProgramId),
    staleTime: 10_000,
  });
}

const ACTIVE_JOB_STATES = new Set(["staging", "validating"]);

export function useAdminCodeProgramJob(jobId: string | undefined) {
  return useQuery({
    queryKey: ["code-programs", "job", jobId],
    queryFn: () => codeProgramApi.getJobStatus(jobId!),
    enabled: Boolean(jobId),
    refetchInterval: (query) => (query.state.data && ACTIVE_JOB_STATES.has(query.state.data.status) ? 1500 : false),
  });
}

export function useAdminCodeProgramUpload(codeProgramId: string) {
  const queryClient = useQueryClient();
  const [progress, setProgress] = useState(0);

  const mutation = useMutation({
    mutationFn: (file: File) => {
      setProgress(0);
      return codeProgramApi.uploadZip(codeProgramId, file, setProgress);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["code-programs", "admin-status", codeProgramId] });
    },
  });

  return { ...mutation, progress };
}

export function useAdminCodeProgramFilesUpload(codeProgramId: string) {
  const queryClient = useQueryClient();
  const [progress, setProgress] = useState(0);

  const mutation = useMutation({
    mutationFn: ({ subject, folderCategory, files }: { subject: string; folderCategory: string | undefined; files: File[] }) => {
      setProgress(0);
      return codeProgramApi.uploadFiles(codeProgramId, subject, folderCategory, files, setProgress);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["code-programs", "admin-status", codeProgramId] });
    },
  });

  return { ...mutation, progress };
}

export function describeCodeProgramError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.body.error.code === "CODE_NOT_FOUND") {
      return "Unknown code — check the code and try again.";
    }
    if (error.body.error.code === "CODE_PROGRAM_NOT_PUBLISHED") {
      return "No program has been published for this code yet.";
    }
    if (error.body.error.code === "CODE_ALREADY_EXISTS") {
      return "This code is already in use.";
    }
    if (error.body.error.code === "CODE_PROGRAM_NOT_FOUND") {
      return "This code program no longer exists.";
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
