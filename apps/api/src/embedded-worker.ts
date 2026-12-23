import type { INestApplication } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Worker } from "bullmq";
import IORedis from "ioredis";
import { createCodeProgramPublishProcessor, createProgramPublishProcessor } from "@bac/worker";
import type { Database } from "./database/database.module";
import { DATABASE_CONNECTION } from "./database/database.module";
import { STORAGE_PROVIDER, type StorageProvider } from "@bac/storage";
import type { AppConfig } from "./config/configuration";

/**
 * Déploiement de test gratuit (Render free tier n'offre pas de Background Worker) :
 * fait tourner les consommateurs BullMQ "program-publish" et "code-program-publish" dans le
 * process API lui-même quand RUN_EMBEDDED_WORKER=true. En production normale, préférer apps/worker séparé.
 */
export function startEmbeddedWorkerIfEnabled(app: INestApplication): Worker[] | null {
  if (process.env.RUN_EMBEDDED_WORKER !== "true") {
    return null;
  }

  const config = app.get(ConfigService<AppConfig, true>);
  const db = app.get<Database>(DATABASE_CONNECTION);
  const storage = app.get<StorageProvider>(STORAGE_PROVIDER);

  const connection = new IORedis(config.get("redisUrl", { infer: true }), { maxRetriesPerRequest: null });
  const programWorker = new Worker("program-publish", createProgramPublishProcessor(db, storage), { connection });
  const codeProgramWorker = new Worker("code-program-publish", createCodeProgramPublishProcessor(db, storage), { connection });

  programWorker.on("ready", () => console.log("[embedded-worker] connected to Redis, listening on queue 'program-publish'"));
  programWorker.on("failed", (job, error) => console.error(`[embedded-worker] job ${job?.id} failed:`, error));
  programWorker.on("error", (error) => console.error("[embedded-worker] error:", error));

  codeProgramWorker.on("ready", () => console.log("[embedded-worker] connected to Redis, listening on queue 'code-program-publish'"));
  codeProgramWorker.on("failed", (job, error) => console.error(`[embedded-worker] job ${job?.id} failed:`, error));
  codeProgramWorker.on("error", (error) => console.error("[embedded-worker] error:", error));

  return [programWorker, codeProgramWorker];
}
