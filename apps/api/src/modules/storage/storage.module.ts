import { Global, Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { AppConfig } from "../../config/configuration";
import { LocalDiskStorageProvider } from "./local-disk-storage.provider";
import { STORAGE_PROVIDER } from "./storage-provider.interface";

@Global()
@Module({
  providers: [
    {
      provide: STORAGE_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => {
        const storageConfig = config.get("storage", { infer: true });
        if (storageConfig.provider === "r2") {
          // Implémentation R2 (S3-compatible) à ajouter en Phase 1 (ADR-0005).
          throw new Error("R2StorageProvider is not implemented yet — use local_disk in dev.");
        }
        return new LocalDiskStorageProvider(storageConfig.localDiskRoot);
      },
    },
  ],
  exports: [STORAGE_PROVIDER],
})
export class StorageModule {}
