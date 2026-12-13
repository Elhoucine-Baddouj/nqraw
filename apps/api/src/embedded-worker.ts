import type { INestApplication } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Worker } from "bullmq";
import IORedis from "ioredis";
import { createProgramPublishProcessor } from "@bac/worker";
import type { Database } from "./database/database.module";
import { DATABASE_CONNECTION } from "./database/database.module";
import { STORAGE_PROVIDER, type StorageProvider } from "@bac/storage";
import type { AppConfig } from "./config/configuration";

/**
 * Déploiement de test gratuit (Render free tier n'offre pas de Background Worker) :
 * fait tourner le consommateur BullMQ "program-publish" dans le process API lui-même
 * quand RUN_EMBEDDED_WORKER=true. En production normale, préférer apps/worker séparé.
 */
export function startEmbeddedWorkerIfEnabled(app: INestApplication): Worker | null {
  if (process.env.RUN_EMBEDDED_WORKER !== "true") {
    return null;
  }

  const config = app.get(ConfigService<AppConfig, true>);
  const db = app.get<Database>(DATABASE_CONNECTION);
  const storage = app.get<StorageProvider>(STORAGE_PROVIDER);

  const connection = new IORedis(config.get("redisUrl", { infer: true }), { maxRetriesPerRequest: null });
  const worker = new Worker("program-publish", createProgramPublishProcessor(db, storage), { connection });

  worker.on("ready", () => console.log("[embedded-worker] connected to Redis, listening on queue 'program-publish'"));
  worker.on("failed", (job, error) => console.error(`[embedded-worker] job ${job?.id} failed:`, error));
  worker.on("error", (error) => console.error("[embedded-worker] error:", error));

  return worker;
}
