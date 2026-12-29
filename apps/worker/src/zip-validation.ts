import type { Readable } from "node:stream";
import posixPath from "node:path/posix";
import type { Entry } from "yauzl";
import { SUBJECT_LABELS, SUBJECTS, type Subject } from "@bac/shared";

export class ZipValidationError extends Error {}

const SUBJECT_BY_LABEL = new Map<string, Subject>(SUBJECTS.map((subject) => [SUBJECT_LABELS[subject].toLowerCase(), subject]));

export interface ParsedEntryPath {
  subject: Subject;
  relativePath: string;
  folderCategory: string | null;
}

/** true pour les entrées "dossier" déclaratives du ZIP (ne portent aucun contenu à écrire). */
export function isDirectoryEntry(entry: Entry): boolean {
  return entry.fileName.endsWith("/");
}

/** Bits de mode Unix dans les attributs externes ZIP ; S_IFLNK = 0xA000 (cf. spec ZIP / unzip source). */
export function isSymlinkEntry(entry: Entry): boolean {
  const unixMode = entry.externalFileAttributes >>> 16;
  return (unixMode & 0xf000) === 0xa000;
}

/**
 * Normalise et valide le chemin d'une entrée ZIP contre tout échappement (ZIP Slip) : rejette
 * `..`, les chemins absolus, les octets nuls. Ne fait aucune I/O — pure validation syntaxique.
 */
export function assertSafeEntryPath(rawName: string): string {
  const normalized = rawName.replace(/\\/g, "/");
  if (normalized.length === 0 || normalized.includes("\0") || normalized.startsWith("/")) {
    throw new ZipValidationError(`Unsafe path in archive: ${rawName}`);
  }

  const resolved = posixPath.normalize(normalized);
  if (resolved === ".." || resolved.startsWith("../") || posixPath.isAbsolute(resolved)) {
    throw new ZipValidationError(`Unsafe path in archive: ${rawName}`);
  }
  return resolved;
}

/**
 * Découpe un chemin d'entrée déjà validé en {subject, folderCategory, relativePath}, conformément
 * à la structure attendue "5 dossiers matière en racine" (DATABASE_DESIGN.md §2.3/2.4). Échoue si
 * le premier segment ne correspond à aucune des 5 matières fixes. Le sous-dossier (2e segment),
 * s'il existe, devient `folderCategory` tel quel — l'admin choisit librement son nom, qu'il
 * corresponde ou non à l'une des catégories connues de `PROGRAM_FOLDER_ORDER`.
 */
export function parseEntryPath(safePath: string): ParsedEntryPath {
  const segments = safePath.split("/");
  const subjectSegment = segments[0]?.toLowerCase();
  const subject = subjectSegment ? SUBJECT_BY_LABEL.get(subjectSegment) : undefined;
  if (!subject || segments.length < 2) {
    throw new ZipValidationError(`Entry is not under one of the 5 expected subject folders: ${safePath}`);
  }

  const remainder = segments.slice(1);
  const relativePath = remainder.join("/");
  const firstRemainderSegment = remainder[0];
  const folderCategory = remainder.length > 1 && firstRemainderSegment ? firstRemainderSegment : null;

  return { subject, relativePath, folderCategory };
}

/**
 * Détecte un unique dossier "wrapper" ajouté par certains outils de zip (ex. "Compresser" sur
 * macOS/Windows enveloppe le contenu sélectionné dans un dossier du même nom que l'archive) :
 * si TOUTES les entrées partagent le même premier segment, que ce segment n'est pas lui-même une
 * matière valide, et que le second segment de CHAQUE entrée est une matière valide, ce premier
 * segment est considéré comme un wrapper à ignorer plutôt qu'un dossier matière invalide.
 */
export function detectWrapperRootSegment(safePaths: readonly string[]): string | null {
  if (safePaths.length === 0) {
    return null;
  }

  const firstSegments = new Set(safePaths.map((path) => path.split("/")[0]));
  if (firstSegments.size !== 1) {
    return null;
  }

  const [root] = firstSegments;
  if (!root || SUBJECT_BY_LABEL.has(root.toLowerCase())) {
    return null;
  }

  const allNestedUnderSubject = safePaths.every((path) => {
    const segments = path.split("/");
    const second = segments[1]?.toLowerCase();
    return segments.length >= 2 && second !== undefined && SUBJECT_BY_LABEL.has(second);
  });

  return allNestedUnderSubject ? root : null;
}

/** Retire le segment wrapper détecté par `detectWrapperRootSegment`, le cas échéant. */
export function stripWrapperRoot(safePath: string, wrapperRoot: string | null): string {
  return wrapperRoot ? safePath.slice(wrapperRoot.length + 1) : safePath;
}

const PDF_MAGIC_BYTES = Buffer.from("%PDF-", "latin1");

export interface StreamValidationLimits {
  maxFileBytes: number;
}

export interface StreamValidationTotals {
  decompressedBytes: number;
  maxDecompressedBytes: number;
}

/**
 * Consomme intégralement le flux décompressé d'une entrée en comptant les octets RÉELS transférés
 * (ne fait jamais confiance à `uncompressedSize` déclaré dans l'en-tête ZIP, qui peut être falsifié
 * — c'est ce comptage réel qui protège contre les ZIP bombes) et vérifie la signature binaire PDF.
 */
export async function validateEntryStream(
  stream: Readable,
  limits: StreamValidationLimits,
  totals: StreamValidationTotals,
): Promise<number> {
  let fileBytes = 0;
  let header = Buffer.alloc(0);

  for await (const chunkUnknown of stream) {
    const chunk = chunkUnknown as Buffer;
    fileBytes += chunk.length;
    totals.decompressedBytes += chunk.length;

    if (header.length < PDF_MAGIC_BYTES.length) {
      header = Buffer.concat([header, chunk]).subarray(0, PDF_MAGIC_BYTES.length);
    }

    if (fileBytes > limits.maxFileBytes) {
      stream.destroy();
      throw new ZipValidationError(`File exceeds the ${limits.maxFileBytes} byte per-file limit`);
    }
    if (totals.decompressedBytes > totals.maxDecompressedBytes) {
      stream.destroy();
      throw new ZipValidationError(`Archive exceeds the ${totals.maxDecompressedBytes} byte decompressed limit`);
    }
  }

  if (!header.equals(PDF_MAGIC_BYTES)) {
    throw new ZipValidationError("File is not a valid PDF (magic byte signature mismatch)");
  }

  return fileBytes;
}
