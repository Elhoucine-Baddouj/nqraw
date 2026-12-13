import { describe, expect, it } from "vitest";
import { MAX_PROGRAM_UPLOAD_JSON_BYTES, MAX_PROGRAM_ZIP_BYTES, PROGRAM_FOLDERS, previousProgramLocation, programFolderRank, rememberRecentProgramPdf, type ProgramCatalogFile } from "./program";

const file = (id: number, name: string): ProgramCatalogFile => ({
  id,
  name,
  relativePath: `Physics/${name}`,
  url: `/manus-storage/${name}`,
  mimeType: "application/pdf",
  size: 100,
});

describe("rememberRecentProgramPdf", () => {
  it("puts the opened PDF first and removes older duplicates", () => {
    const result = rememberRecentProgramPdf(
      [{ ...file(1, "old.pdf"), openedAt: 10 }, { ...file(2, "other.pdf"), openedAt: 8 }],
      file(1, "old.pdf"),
      20,
    );
    expect(result.map(item => [item.id, item.openedAt])).toEqual([[1, 20], [2, 8]]);
  });
});

describe("program upload limits", () => {
  it("leaves room for base64 expansion of the maximum ZIP", () => {
    const expandedZipBytes = Math.ceil(MAX_PROGRAM_ZIP_BYTES * 4 / 3);
    expect(MAX_PROGRAM_UPLOAD_JSON_BYTES).toBeGreaterThan(expandedZipBytes);
  });
});

describe("program folder hierarchy", () => {
  it("keeps the required folders in the exact shared order", () => {
    expect(PROGRAM_FOLDERS).toEqual([
      "Cours",
      "Résumé",
      "Exercices",
      "Corrections des exercices",
      "Devoirs",
      "Corrections des devoirs",
      "Nationaux et corrections",
    ]);
    expect(programFolderRank("Nationaux et corrections/exam.pdf")).toBe(6);
    expect(programFolderRank("Cours/lesson.pdf")).toBe(0);
  });

  it("returns to the subject first, then to all subjects", () => {
    expect(previousProgramLocation({ subject: "Math", folder: "Cours" })).toEqual({ subject: "Math", folder: null });
    expect(previousProgramLocation({ subject: "Math", folder: null })).toEqual({ subject: null, folder: null });
  });
});
