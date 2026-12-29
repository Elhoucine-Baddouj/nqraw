/** Les trois filières scientifiques du Bac marocain couvertes par le produit. */
export const FILIERES = ["SM", "PC", "SVT"] as const;
export type Filiere = (typeof FILIERES)[number];

/** Les cinq matières fixes, dans l'ordre d'affichage exigé par le cahier des charges. */
export const SUBJECTS = ["math", "physics", "svt", "english", "philosophy"] as const;
export type Subject = (typeof SUBJECTS)[number];

export const SUBJECT_LABELS: Record<Subject, string> = {
  math: "Math",
  physics: "Physics",
  svt: "SVT",
  english: "English",
  philosophy: "Philosophy",
};

/**
 * Ordre normalisé des dossiers Program, appliqué uniquement aux dossiers réellement
 * présents dans les fichiers publiés — ne jamais créer de dossier vide pour compléter cet ordre.
 */
export const PROGRAM_FOLDER_ORDER = [
  "Cours",
  "Résumé",
  "Exercices",
  "Corrections des exercices",
  "Devoirs",
  "Corrections des devoirs",
  "Nationaux et corrections",
] as const;

/**
 * Ordonne des noms de dossiers pour l'affichage : les catégories connues d'abord, dans l'ordre
 * `PROGRAM_FOLDER_ORDER`, puis tout dossier personnalisé (nom libre choisi par l'admin, dans un
 * ZIP ou via l'ajout direct de fichiers) par ordre alphabétique — aucun dossier n'est filtré, que
 * son nom soit connu ou non.
 */
export function orderProgramFolderNames(names: readonly string[]): string[] {
  const known = PROGRAM_FOLDER_ORDER.filter((name) => names.includes(name));
  const custom = names.filter((name) => !(PROGRAM_FOLDER_ORDER as readonly string[]).includes(name)).sort((a, b) => a.localeCompare(b));
  return [...known, ...custom];
}

/** Échéance fixe du Bac 2027 — ne jamais rendre cette date dynamique. */
export const BAC_2027_DEADLINE_ISO = "2027-06-04T00:00:00.000Z";
