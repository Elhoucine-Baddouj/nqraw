import { z } from "zod";

export const studentSpaceFolderCreateSchema = z.object({
  name: z.string().trim().min(1, "Folder name is required").max(255),
  parentFolderId: z.string().uuid().nullable().optional(),
});
export type StudentSpaceFolderCreateInput = z.infer<typeof studentSpaceFolderCreateSchema>;
