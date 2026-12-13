import { zipSync, strToU8 } from "fflate";
import { inArray } from "drizzle-orm";
import { programCategories, programFiles } from "../drizzle/schema";
import { getDb, getProgramCatalog } from "../server/db";
import { uploadProgramArchive } from "../server/programService";
import { PROGRAM_SUBJECTS, type ProgramCategory } from "../shared/program";

function archive(category: ProgramCategory, revision: number, missing?: string) {
  const entries = Object.fromEntries(
    PROGRAM_SUBJECTS.filter(subject => subject !== missing).map(subject => [
      `${subject}/Unit ${revision}/${category}-${subject}-${revision}.txt`,
      strToU8(`${category} ${subject} revision ${revision}`),
    ]),
  );
  if (category === "SM" && revision === 2) {
    entries["Math/Unit 2/Extra/practice.txt"] = strToU8("replacement-only file");
  }
  return Buffer.from(zipSync(entries)).toString("base64");
}

async function main() {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const categories = ["SM", "PC"] as const;

  await db.delete(programFiles).where(inArray(programFiles.category, categories));
  await db.delete(programCategories).where(inArray(programCategories.category, categories));

  try {
    const first = await uploadProgramArchive({
      category: "SM",
      fileName: "sm-v1.zip",
      archiveBase64: archive("SM", 1),
      updatedBy: 0,
    });
    if (first.fileCount !== 5) throw new Error("Initial SM upload count mismatch");

    const replacement = await uploadProgramArchive({
      category: "SM",
      fileName: "sm-v2.zip",
      archiveBase64: archive("SM", 2),
      updatedBy: 0,
    });
    if (replacement.fileCount !== 6 || replacement.version === first.version) {
      throw new Error("SM replacement was not atomic and versioned");
    }

    await uploadProgramArchive({
      category: "PC",
      fileName: "pc-v1.zip",
      archiveBase64: archive("PC", 1),
      updatedBy: 0,
    });

    const sm = await getProgramCatalog("SM");
    const pc = await getProgramCatalog("PC");
    const svt = await getProgramCatalog("SVT");
    if (sm.fileCount !== 6 || pc.fileCount !== 5 || svt.fileCount !== 0) {
      throw new Error("Category isolation check failed");
    }
    if (!sm.subjects.Math.some(file => file.relativePath === "Unit 2/Extra/practice.txt")) {
      throw new Error("Nested relative path was not preserved");
    }
    if (sm.subjects.Math.some(file => file.name.includes("-1"))) {
      throw new Error("Old SM files survived replacement");
    }

    let rejected = false;
    try {
      await uploadProgramArchive({
        category: "SM",
        fileName: "sm-invalid.zip",
        archiveBase64: archive("SM", 3, "Philosophy"),
        updatedBy: 0,
      });
    } catch {
      rejected = true;
    }
    if (!rejected) throw new Error("Invalid ZIP was accepted");
    const afterInvalid = await getProgramCatalog("SM");
    if (afterInvalid.version !== replacement.version || afterInvalid.fileCount !== 6) {
      throw new Error("Invalid ZIP changed the active SM release");
    }

    console.log(JSON.stringify({
      replacement: { oldVersion: first.version, activeVersion: replacement.version },
      categoryCounts: { SM: sm.fileCount, PC: pc.fileCount, SVT: svt.fileCount },
      nestedPathPreserved: true,
      invalidArchiveRejectedWithoutDataLoss: true,
    }, null, 2));
  } finally {
    await db.delete(programFiles).where(inArray(programFiles.category, categories));
    await db.delete(programCategories).where(inArray(programCategories.category, categories));
  }
}

main()
  .then(() => process.exit(0))
  .catch(error => {
    console.error(error);
    process.exit(1);
  });
