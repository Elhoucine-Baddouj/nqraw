import * as argon2 from "argon2";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { admins } from "./schema";

/**
 * Provisionnement initial d'un compte admin — à exécuter une fois, hors dépôt de code
 * (secrets jamais committés). Usage : ADMIN_USERNAME=... ADMIN_PASSWORD=... tsx src/database/seed-admin.ts
 */
async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;

  if (!databaseUrl || !username || !password) {
    throw new Error("DATABASE_URL, ADMIN_USERNAME and ADMIN_PASSWORD are all required");
  }
  if (password.length < 12) {
    throw new Error("ADMIN_PASSWORD must be at least 12 characters");
  }

  const sql = postgres(databaseUrl, { max: 1 });
  const db = drizzle(sql);

  const passwordHash = await argon2.hash(password, { type: argon2.argon2id, memoryCost: 19 * 1024, timeCost: 2, parallelism: 1 });
  await db.insert(admins).values({ username, passwordHash });

  console.log(`Admin account "${username}" created.`);
  await sql.end();
}

main().catch((error) => {
  console.error("Seed failed:", error);
  process.exitCode = 1;
});
