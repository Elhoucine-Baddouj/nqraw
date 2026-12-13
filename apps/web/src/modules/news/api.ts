import { apiClient, ApiError } from "../../lib/api-client";

export interface Announcement {
  id: string;
  title: string;
  message: string;
  imageStorageKey: string | null;
  createdByAdminId: string;
  createdAt: string;
  updatedAt: string;
}

export interface PdfLibraryItem {
  id: string;
  title: string;
  description: string | null;
  storageKey: string;
  sizeBytes: number;
  createdByAdminId: string;
  createdAt: string;
  updatedAt: string;
}

export interface NewsFeed {
  announcements: Announcement[];
  pdfBooks: PdfLibraryItem[];
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export function announcementImageUrl(id: string): string {
  return `/api/v1/news/announcements/${id}/image`;
}

export function pdfBookFileUrl(id: string): string {
  return `/api/v1/news/books/${id}/file`;
}

async function createAnnouncement(input: { title: string; message: string; image?: File }): Promise<Announcement> {
  const form = new FormData();
  form.append("title", input.title);
  form.append("message", input.message);
  if (input.image) form.append("image", input.image);
  const res = await fetch("/api/v1/admin/announcements", { method: "POST", credentials: "include", body: form });
  const body = await res.json();
  if (!res.ok) throw new ApiError(res.status, body);
  return body;
}

async function createPdfLibraryItem(input: { title: string; description?: string; file: File }): Promise<PdfLibraryItem> {
  const form = new FormData();
  form.append("title", input.title);
  if (input.description) form.append("description", input.description);
  form.append("file", input.file);
  const res = await fetch("/api/v1/admin/pdf-library", { method: "POST", credentials: "include", body: form });
  const body = await res.json();
  if (!res.ok) throw new ApiError(res.status, body);
  return body;
}

export const newsApi = {
  getFeed: () => apiClient.get<NewsFeed>("/news"),
  listAnnouncements: (page: number) => apiClient.get<Page<Announcement>>(`/admin/announcements?page=${page}&pageSize=20`),
  createAnnouncement,
  updateAnnouncement: (id: string, input: { title?: string; message?: string }) =>
    apiClient.patch<Announcement>(`/admin/announcements/${id}`, input),
  deleteAnnouncement: (id: string) => apiClient.delete<void>(`/admin/announcements/${id}`),
  listPdfLibrary: (page: number) => apiClient.get<Page<PdfLibraryItem>>(`/admin/pdf-library?page=${page}&pageSize=20`),
  createPdfLibraryItem,
  updatePdfLibraryItem: (id: string, input: { title?: string; description?: string }) =>
    apiClient.patch<PdfLibraryItem>(`/admin/pdf-library/${id}`, input),
  deletePdfLibraryItem: (id: string) => apiClient.delete<void>(`/admin/pdf-library/${id}`),
};
