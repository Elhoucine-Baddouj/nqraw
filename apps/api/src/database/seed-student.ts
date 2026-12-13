import * as argon2 from "argon2";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { students } from "@bac/db";

/**
 * Provisionnement d'un compte élève de test pour le développement local, en attendant le
 * module Students admin (Phase 2, voir IMPLEMENTATION_ROADMAP.md). Usage :
 * STUDENT_USERNAME=... STUDENT_PASSWORD=... STUDENT_FULL_NAME=... STUDENT_FILIERE=SM|PC|SVT
 * STUDENT_GMAIL=... STUDENT_PHONE=... tsx src/database/seed-student.ts
 */
async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  const username = process.env.STUDENT_USERNAME;
  const password = process.env.STUDENT_PASSWORD;
  const fullName = process.env.STUDENT_FULL_NAME ?? "Test Student";
  const filiere = (process.env.STUDENT_FILIERE ?? "SM") as "SM" | "PC" | "SVT";
  const gmail = process.env.STUDENT_GMAIL ?? "test.student@gmail.com";
  const phoneNumber = process.env.STUDENT_PHONE ?? "+212600000000";

  if (!databaseUrl || !username || !password) {
    throw new Error("DATABASE_URL, STUDENT_USERNAME and STUDENT_PASSWORD are all required");
  }
  if (password.length < 12) {
    throw new Error("STUDENT_PASSWORD must be at least 12 characters");
  }

  const sql = postgres(databaseUrl, { max: 1 });
  const db = drizzle(sql);

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19 * 1024,
    timeCost: 2,
    parallelism: 1,
  });

  await db.insert(students).values({ fullName, phoneNumber, gmail, username, filiere, passwordHash });

  console.log(`Student account "${username}" created (filiere: ${filiere}).`);
  await sql.end();
}

main().catch((error) => {
  console.error("Seed failed:", error);
  process.exitCode = 1;
});
