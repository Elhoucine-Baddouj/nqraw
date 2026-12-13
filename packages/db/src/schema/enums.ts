import { pgEnum } from "drizzle-orm/pg-core";

export const filiereEnum = pgEnum("filiere", ["SM", "PC", "SVT"]);
export const studentAuthProviderEnum = pgEnum("student_auth_provider", ["local", "google"]);

/** Les 5 matières fixes (cahier des charges) — doit rester synchronisé avec `SUBJECTS` de @bac/shared. */
export const subjectEnum = pgEnum("subject", ["math", "physics", "svt", "english", "philosophy"]);

export const programVersionStatusEnum = pgEnum("program_version_status", [
  "staging",
  "validating",
  "published",
  "failed",
]);
