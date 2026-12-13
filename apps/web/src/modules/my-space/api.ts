import { apiClient, ApiError } from "../../lib/api-client";

export interface StudentSpaceFolder {
  id: string;
  name: string;
  parentFolderId: string | null;
  createdAt: string;
}

export interface StudentSpaceFile {
  id: string;
  folderId: string | null;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface Breadcrumb {
  id: string;
  name: string;
}

export interface StudentSpaceContents {
  folders: StudentSpaceFolder[];
  files: StudentSpaceFile[];
  breadcrumbs: Breadcrumb[];
}

export function studentSpaceFileUrl(fileId: string): string {
  return `/api/v1/student-space/files/${fileId}`;
}

async function uploadFiles(folderId: string | null, files: File[]): Promise<{ files: StudentSpaceFile[] }> {
  const form = new FormData();
  for (const file of files) form.append("files", file);
  const query = folderId ? `?folderId=${encodeURIComponent(folderId)}` : "";
  const res = await fetch(`/api/v1/student-space/upload${query}`, {
    method: "POST",
    credentials: "include",
    body: form,
  });
  const body = await res.json();
  if (!res.ok) throw new ApiError(res.status, body);
  return body;
}

export const studentSpaceApi = {
  listContents: (folderId: string | null) =>
    apiClient.get<StudentSpaceContents>(folderId ? `/student-space/folders/${folderId}` : "/student-space/folders"),
  createFolder: (name: string, parentFolderId: string | null) =>
    apiClient.post<{ folder: StudentSpaceFolder }>("/student-space/folders", { name, parentFolderId }),
  deleteFolder: (id: string) => apiClient.delete<void>(`/student-space/folders/${id}`),
  uploadFiles,
  deleteFile: (id: string) => apiClient.delete<void>(`/student-space/files/${id}`),
};
