const PDF_MAGIC_BYTES = Buffer.from("%PDF-", "latin1");

/** Vérifie la signature binaire PDF d'un buffer déjà entièrement en mémoire (upload direct, hors ZIP). */
export function isValidPdfBuffer(buffer: Buffer): boolean {
  return buffer.subarray(0, PDF_MAGIC_BYTES.length).equals(PDF_MAGIC_BYTES);
}
