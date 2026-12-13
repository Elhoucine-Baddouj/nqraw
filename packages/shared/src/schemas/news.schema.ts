import { z } from "zod";

export const announcementCreateSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  message: z.string().trim().min(1, "Message is required").max(20_000),
});
export type AnnouncementCreateInput = z.infer<typeof announcementCreateSchema>;

export const announcementUpdateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  message: z.string().trim().min(1).max(20_000).optional(),
});
export type AnnouncementUpdateInput = z.infer<typeof announcementUpdateSchema>;

export const pdfLibraryItemCreateSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().trim().max(2_000).optional(),
});
export type PdfLibraryItemCreateInput = z.infer<typeof pdfLibraryItemCreateSchema>;

export const pdfLibraryItemUpdateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(2_000).optional(),
});
export type PdfLibraryItemUpdateInput = z.infer<typeof pdfLibraryItemUpdateSchema>;

export const adminPaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type AdminPaginationQuery = z.infer<typeof adminPaginationQuerySchema>;
