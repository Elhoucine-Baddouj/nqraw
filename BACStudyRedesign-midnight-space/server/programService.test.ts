import { describe, expect, it } from "vitest";
import { safeStoragePath } from "./programService";

describe("safeStoragePath", () => {
  it("transliterates accented names and keeps the path ASCII-safe", () => {
    const result = safeStoragePath("Cours/Électricité générale – résumé.pdf");

    expect(result).toBe("Cours/Electricite_generale_resume.pdf");
    expect(result).toMatch(/^[\x00-\x7F]+$/);
  });

  it("replaces unsafe and empty path segments", () => {
    const result = safeStoragePath("folder/<bad>|name?.pdf");

    expect(result).toBe("folder/bad_name_.pdf");
    expect(result).toMatch(/^[A-Za-z0-9._/-]+$/);
  });
});
