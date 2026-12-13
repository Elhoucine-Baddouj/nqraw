import { Global, Module, type OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createDb, type Database } from "@bac/db";
import type { AppConfig } from "../config/configuration";

export const DATABASE_CONNECTION = "DATABASE_CONNECTION";
export type { Database };

@Global()
@Module({
  providers: [
    {
      provide: DATABASE_CONNECTION,
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => createDb(config.get("databaseUrl", { infer: true })),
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
