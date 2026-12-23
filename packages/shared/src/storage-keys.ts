/** Clés de stockage Program partagées entre l'API (écrit le staging, lit les fichiers publiés) et le worker (lit le staging, écrit les fichiers publiés). */

export function programStagingZipKey(programVersionId: string): string {
  return `program-staging/${programVersionId}.zip`;
}

export function programFileStorageKey(filiere: string, programVersionId: string, subject: string, relativePath: string): string {
  return `program/${filiere}/${programVersionId}/${subject}/${relativePath}`;
}

export function codeProgramStagingZipKey(codeProgramVersionId: string): string {
  return `code-program-staging/${codeProgramVersionId}.zip`;
}

export function codeProgramFileStorageKey(codeProgramId: string, codeProgramVersionId: string, subject: string, relativePath: string): string {
  return `code-program/${codeProgramId}/${codeProgramVersionId}/${subject}/${relativePath}`;
}

export function studentSpaceFileStorageKey(studentId: string, fileId: string, extension: string): string {
  return `student-space/${studentId}/${fileId}.${extension}`;
}

export function announcementImageStorageKey(announcementId: string, extension: string): string {
  return `announcements/${announcementId}/image.${extension}`;
}

export function pdfLibraryItemStorageKey(itemId: string, extension: string): string {
  return `pdf-library/${itemId}.${extension}`;
}
