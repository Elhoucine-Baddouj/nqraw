import { z } from "zod";
import { SUBJECTS } from "../constants/filiere";

/**
 * Métadonnées d'un ajout direct de fichier(s) (hors ZIP) à un Program ou Code program.
 * `folderCategory` accepte n'importe quel nom (pas limité aux 7 catégories connues de
 * `PROGRAM_FOLDER_ORDER`) : l'admin choisit librement le nom du dossier, comme dans un ZIP.
 */
export const programDirectFileMetaSchema = z.object({
  subject: z.enum(SUBJECTS),
  folderCategory: z.string().trim().min(1, "Folder name cannot be empty").max(100, "Folder name is too long").optional(),
});
export type ProgramDirectFileMetaInput = z.infer<typeof programDirectFileMetaSchema>;
