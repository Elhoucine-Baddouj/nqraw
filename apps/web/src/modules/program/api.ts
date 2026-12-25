import { apiClient, ApiError, type ApiErrorBody } from "../../lib/api-client";

export interface ProgramFileEntry {
  id: string;
  name: string;
  sizeBytes: number;
}

export interface ProgramFolder {
  name: string;
  files: ProgramFileEntry[];
}

export interface ProgramSubjectCatalogue {
  subject: string;
  label: string;
  folders: ProgramFolder[];
  looseFiles: ProgramFileEntry[];
}

export interface ProgramCatalogue {
  filiere: string;
  versionId: string;
  publishedAt: string | null;
  subjects: ProgramSubjectCatalogue[];
}

export interface ProgramStatus {
  versionId: string;
  zipOriginalFilename: string;
  fileCount: number;
  totalSizeBytes: number;
  publishedAt: string | null;
  versionNumber: number;
}

export type ProgramJobState = "staging" | "validating" | "published" | "failed";

export interface ProgramJobStatus {
  jobId: string;
  status: ProgramJobState;
  failureReason: string | null;
  fileCount: number;
  totalSizeBytes: number;
}

export function programFileUrl(filiere: string, fileId: string): string {
  return `/api/v1/program/${filiere}/files/${fileId}`;
}

function uploadZipRaw(filiere: string, file: File, onProgress?: (percent: number) => void): Promise<{ jobId: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/v1/admin/program/${filiere}/upload`);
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

export interface DirectFilesUploadResult {
  versionId: string;
  fileCount: number;
  totalSizeBytes: number;
}

/** Upload multipart réutilisable (fichiers + matière + dossier optionnel), sans passer par un ZIP. */
export function uploadDirectFilesRaw(
  url: string,
  subject: string,
  folderCategory: string | undefined,
  files: File[],
  onProgress?: (percent: number) => void,
): Promise<DirectFilesUploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.withCredentials = true;

    const formData = new FormData();
    formData.append("subject", subject);
    if (folderCategory) formData.append("folderCategory", folderCategory);
    for (const file of files) formData.append("files", file, file.name);

    xhr.upload.onprogress = (event) => {
      if (onProgress && event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(JSON.parse(xhr.responseText) as DirectFilesUploadResult);
        return;
      }
      try {
        reject(new ApiError(xhr.status, JSON.parse(xhr.responseText) as ApiErrorBody));
      } catch {
        reject(new Error(`Upload failed with status ${xhr.status}`));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.send(formData);
  });
}

export const programApi = {
  getCatalogue: (filiere: string) => apiClient.get<ProgramCatalogue>(`/program/${filiere}`),
  getAdminStatus: (filiere: string) => apiClient.get<ProgramStatus | null>(`/admin/program/${filiere}/status`),
  getJobStatus: (jobId: string) => apiClient.get<ProgramJobStatus>(`/admin/program/jobs/${jobId}`),
  uploadZip: uploadZipRaw,
  deleteActiveVersion: (filiere: string) => apiClient.delete<void>(`/admin/program/${filiere}`),
  uploadFiles: (filiere: string, subject: string, folderCategory: string | undefined, files: File[], onProgress?: (percent: number) => void) =>
    uploadDirectFilesRaw(`/api/v1/admin/program/${filiere}/files`, subject, folderCategory, files, onProgress),
};
