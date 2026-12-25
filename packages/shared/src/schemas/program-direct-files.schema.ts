import { z } from "zod";
import { SUBJECTS, PROGRAM_FOLDER_ORDER } from "../constants/filiere";

/** Métadonnées d'un ajout direct de fichier(s) (hors ZIP) à un Program ou Code program. */
export const programDirectFileMetaSchema = z.object({
  subject: z.enum(SUBJECTS),
  folderCategory: z.enum(PROGRAM_FOLDER_ORDER).optional(),
});
export type ProgramDirectFileMetaInput = z.infer<typeof programDirectFileMetaSchema>;
