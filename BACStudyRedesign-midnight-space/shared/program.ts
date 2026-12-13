export const PROGRAM_CATEGORIES = ["SM", "PC", "SVT"] as const;
export const PROGRAM_SUBJECTS = [
  "Math",
  "Physics",
  "SVT",
  "English",
  "Philosophy",
] as const;

export const PROGRAM_FOLDERS = [
  "Cours",
  "Résumé",
  "Exercices",
  "Corrections des exercices",
  "Devoirs",
  "Corrections des devoirs",
  "Nationaux et corrections",
] as const;

export type ProgramFolder = (typeof PROGRAM_FOLDERS)[number];

export function programFolderRank(relativePath: string): number {
  const folder = relativePath.split("/").filter(Boolean)[0];
  const rank = PROGRAM_FOLDERS.indexOf(folder as ProgramFolder);
  return rank === -1 ? PROGRAM_FOLDERS.length : rank;
}

export function previousProgramLocation(location: { subject: string | null; folder: ProgramFolder | null }) {
  return location.folder ? { subject: location.subject, folder: null } : { subject: null, folder: null };
}

export type ProgramCategory = (typeof PROGRAM_CATEGORIES)[number];
export type ProgramSubject = (typeof PROGRAM_SUBJECTS)[number];

const PROGRAM_SUBJECT_ALIASES: Record<string, ProgramSubject> = {
  math: "Math",
  physic: "Physics",
  physics: "Physics",
  svt: "SVT",
  english: "English",
  philosophy: "Philosophy",
};

export function programSubjectFromFolder(folderName: string): ProgramSubject | null {
  return PROGRAM_SUBJECT_ALIASES[folderName.trim().toLocaleLowerCase()] ?? null;
}

export const MAX_PROGRAM_ZIP_BYTES = 200 * 1024 * 1024;
export const MAX_PROGRAM_UPLOAD_JSON_BYTES = 300 * 1024 * 1024;
export const MAX_PROGRAM_UNCOMPRESSED_BYTES = 400 * 1024 * 1024;
export const MAX_PROGRAM_FILE_BYTES = 200 * 1024 * 1024;
export const MAX_PROGRAM_FILES = 800;

export type ProgramCatalogFile = {
  id: number;
  name: string;
  relativePath: string;
  url: string;
  mimeType: string;
  size: number;
};

export type ProgramCatalog = {
  category: ProgramCategory;
  version: string | null;
  zipName: string | null;
  fileCount: number;
  totalBytes: number;
  updatedAtMs: number | null;
  subjects: Record<ProgramSubject, ProgramCatalogFile[]>;
};

export type RecentProgramPdf = ProgramCatalogFile & { openedAt: number };

export function rememberRecentProgramPdf(
  history: RecentProgramPdf[],
  file: ProgramCatalogFile,
  openedAt: number,
): RecentProgramPdf[] {
  return [
    { ...file, openedAt },
    ...history.filter(item => item.id !== file.id),
  ].slice(0, 6);
}

export function isProgramCategory(value: string): value is ProgramCategory {
  return PROGRAM_CATEGORIES.includes(value as ProgramCategory);
}

export function isProgramSubject(value: string): value is ProgramSubject {
  return PROGRAM_SUBJECTS.includes(value as ProgramSubject);
}
