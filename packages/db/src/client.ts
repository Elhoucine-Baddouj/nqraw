import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;

export function createDb(databaseUrl: string, options?: { maxConnections?: number }): Database {
  const sql = postgres(databaseUrl, { max: options?.maxConnections ?? 10 });
  return drizzle(sql, { schema });
}
