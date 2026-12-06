import { Global, Module, type OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import type { AppConfig } from "../config/configuration";
import * as schema from "./schema";

export const DATABASE_CONNECTION = "DATABASE_CONNECTION";
export type Database = PostgresJsDatabase<typeof schema>;

@Global()
@Module({
  providers: [
    {
      provide: DATABASE_CONNECTION,
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => {
        const sql = postgres(config.get("databaseUrl", { infer: true }), {
          max: 10,
        });
        return drizzle(sql, { schema });
      },
    },
  ],
  exports: [DATABASE_CONNECTION],
})
export class DatabaseModule implements OnModuleDestroy {
  async onModuleDestroy() {
    // La fermeture propre du pool est gérée par le processus hôte (SIGTERM) en production ;
    // rien à faire ici de spécifique pour l'instant.
  }
}
