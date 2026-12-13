import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { PROGRAM_SUBJECTS } from "../shared/program";
import { extractProgramArchive } from "./programArchive";

function buildZip(
  omitted?: string,
  prefix = "",
  extra: Record<string, Uint8Array> = {},
) {
  const entries = Object.fromEntries(
    PROGRAM_SUBJECTS.filter(subject => subject !== omitted).map(subject => [
      `${prefix}${subject}/Unit 1/${subject}-lesson.txt`,
      strToU8(`${subject} lesson`),
    ]),
  );
  return Buffer.from(zipSync({ ...entries, ...extra }));
}

describe("extractProgramArchive", () => {
  it("accepts exactly the five subject roots and preserves nested relative paths", async () => {
    const files = await extractProgramArchive(buildZip());

    expect(files).toHaveLength(5);
    expect(files.map(file => file.subject)).toEqual(PROGRAM_SUBJECTS);
    expect(files[0]?.relativePath).toBe("Unit 1/Math-lesson.txt");
    expect(files[0]?.data.toString()).toBe("Math lesson");
  });

  it("accepts a single wrapping folder commonly created by ZIP tools", async () => {
    const files = await extractProgramArchive(buildZip(undefined, "BAC-SM/"));

    expect(files).toHaveLength(5);
    expect(files.every(file => !file.relativePath.startsWith("BAC-SM"))).toBe(true);
  });

  it("accepts a named wrapper folder with spaces", async () => {
    const files = await extractProgramArchive(buildZip(undefined, "BAC F JIB/"));

    expect(files).toHaveLength(5);
    expect(files[0]?.relativePath).toBe("Unit 1/Math-lesson.txt");
  });

  it("ignores metadata beside a named wrapper folder", async () => {
    const files = await extractProgramArchive(
      buildZip(undefined, "BAC F JIB/", { "README.txt": strToU8("metadata") }),
    );

    expect(files).toHaveLength(5);
    expect(files.every(file => file.name !== "README.txt")).toBe(true);
  });

  it("rejects an archive with a missing required subject", async () => {
    await expect(extractProgramArchive(buildZip("Philosophy"))).rejects.toThrow(
      "Missing required subject folder: Philosophy",
    );
  });

  it("rejects unexpected top-level content", async () => {
    await expect(
      extractProgramArchive(buildZip(undefined, "", { "Other/file.txt": strToU8("x") })),
    ).rejects.toThrow('Unexpected top-level item "Other"');
  });
});
