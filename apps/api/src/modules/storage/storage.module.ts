import { Global, Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { AppConfig } from "../../config/configuration";
import { LocalDiskStorageProvider, R2StorageProvider, STORAGE_PROVIDER } from "@bac/storage";

@Global()
@Module({
  providers: [
    {
      provide: STORAGE_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => {
        const storageConfig = config.get("storage", { infer: true });
        if (storageConfig.provider === "r2") {
          const { accountId, accessKeyId, secretAccessKey, bucket } = storageConfig.r2;
          if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
            throw new Error(
              "STORAGE_PROVIDER=r2 requires R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_BUCKET.",
            );
          }
          return new R2StorageProvider({ accountId, accessKeyId, secretAccessKey, bucket });
        }
        return new LocalDiskStorageProvider(storageConfig.localDiskRoot);
      },
    },
  ],
  exports: [STORAGE_PROVIDER],
})
export class StorageModule {}
