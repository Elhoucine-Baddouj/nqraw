import { apiClient, ApiError, type ApiErrorBody } from "../../lib/api-client";
import { uploadDirectFilesRaw, type DirectFilesUploadResult, type ProgramFileEntry, type ProgramFolder, type ProgramJobState, type ProgramSubjectCatalogue } from "./api";

export interface CodeProgramCatalogue {
  code: string;
  label: string;
  versionId: string;
  publishedAt: string | null;
  subjects: ProgramSubjectCatalogue[];
}

export interface CodeProgramStatus {
  versionId: string;
  zipOriginalFilename: string;
  fileCount: number;
  totalSizeBytes: number;
  publishedAt: string | null;
  versionNumber: number;
}

export interface CodeProgramSummary {
  id: string;
  code: string;
  label: string;
  teacherName: string | null;
  teacherEmail: string | null;
  createdAt: string;
}

export interface CodeProgramCreatePayload {
  code: string;
  label: string;
  teacherName: string;
  teacherEmail: string;
}

export interface CodeProgramUpdatePayload {
  code?: string;
  label?: string;
  teacherName?: string;
  teacherEmail?: string;
}

export type { ProgramFileEntry, ProgramFolder };

export interface CodeProgramJobStatus {
  jobId: string;
  status: ProgramJobState;
  failureReason: string | null;
  fileCount: number;
  totalSizeBytes: number;
}

export interface CodeProgramRedeemer {
  studentId: string;
  fullName: string;
  gmail: string;
  firstRedeemedAt: string;
  lastRedeemedAt: string;
}

export function codeProgramFileUrl(code: string, fileId: string): string {
  return `/api/v1/code-programs/${encodeURIComponent(code)}/files/${fileId}`;
}

function uploadZipRaw(codeProgramId: string, file: File, onProgress?: (percent: number) => void): Promise<{ jobId: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/v1/admin/code-programs/${codeProgramId}/upload`);
    xhr.withCredentials = true;
    xhr.setRequestHeader("Content-Type", "application/zip");
    xhr.setRequestHeader("X-Original-Filename", encodeURIComponent(file.name));

    xhr.upload.onprogress = (event) => {
      if (onProgress && event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(JSON.parse(xhr.responseText) as { jobId: string });
        return;
      }
      try {
        reject(new ApiError(xhr.status, JSON.parse(xhr.responseText) as ApiErrorBody));
      } catch {
        reject(new Error(`Upload failed with status ${xhr.status}`));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.send(file);
  });
}

export const codeProgramApi = {
  redeem: (code: string) => apiClient.get<CodeProgramCatalogue>(`/code-programs/${encodeURIComponent(code)}`),
  listAdmin: () => apiClient.get<CodeProgramSummary[]>("/admin/code-programs"),
  create: (payload: CodeProgramCreatePayload) => apiClient.post<CodeProgramSummary>("/admin/code-programs", payload),
  update: (codeProgramId: string, payload: CodeProgramUpdatePayload) =>
    apiClient.patch<CodeProgramSummary>(`/admin/code-programs/${codeProgramId}`, payload),
  remove: (codeProgramId: string) => apiClient.delete<void>(`/admin/code-programs/${codeProgramId}`),
  getAdminStatus: (codeProgramId: string) => apiClient.get<CodeProgramStatus | null>(`/admin/code-programs/${codeProgramId}/status`),
  getRedeemers: (codeProgramId: string) => apiClient.get<CodeProgramRedeemer[]>(`/admin/code-programs/${codeProgramId}/redeemers`),
  getJobStatus: (jobId: string) => apiClient.get<CodeProgramJobStatus>(`/admin/code-programs/jobs/${jobId}`),
  uploadZip: uploadZipRaw,
  uploadFiles: (
    codeProgramId: string,
    subject: string,
    folderCategory: string | undefined,
    files: File[],
    onProgress?: (percent: number) => void,
  ): Promise<DirectFilesUploadResult> =>
    uploadDirectFilesRaw(`/api/v1/admin/code-programs/${codeProgramId}/files`, subject, folderCategory, files, onProgress),
};
