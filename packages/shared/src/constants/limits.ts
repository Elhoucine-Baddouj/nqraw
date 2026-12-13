/** Limites de fichiers reprises telles qu'exigées par le cahier des charges. */
export const FILE_LIMITS = {
  programZip: {
    maxCompressedBytes: 200 * 1024 * 1024,
    maxDecompressedBytes: 400 * 1024 * 1024,
    maxFileBytes: 200 * 1024 * 1024,
    maxFileCount: 800,
  },
  myImage: {
    maxBytes: 10 * 1024 * 1024,
  },
  myPdf: {
    maxBytes: 200 * 1024 * 1024,
  },
  announcementImage: {
    maxBytes: 10 * 1024 * 1024,
  },
  pdfLibraryItem: {
    maxBytes: 200 * 1024 * 1024,
  },
  studentSpace: {
    maxFolderCount: 300,
    maxFileCount: 500,
    maxTotalStorageBytes: 500 * 1024 * 1024,
    maxFolderDepth: 8,
  },
} as const;

export const ACCEPTED_IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/heic",
  "image/avif",
  "image/bmp",
] as const;

export const ACCEPTED_ANNOUNCEMENT_IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
] as const;

export const ACCEPTED_PDF_MIME_TYPE = "application/pdf";

/** Durée de session (heures), identique pour les comptes élève et admin. */
export const SESSION_DURATION_HOURS = 12;
