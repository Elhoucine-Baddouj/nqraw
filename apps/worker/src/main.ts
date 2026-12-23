import "dotenv/config";
import { Worker } from "bullmq";
import IORedis from "ioredis";
import { createDb } from "@bac/db";
import { LocalDiskStorageProvider, R2StorageProvider, type StorageProvider } from "@bac/storage";
import { createProgramPublishProcessor } from "./program-publish.processor";
import { createCodeProgramPublishProcessor } from "./code-program-publish.processor";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function createStorageProvider(): StorageProvider {
  const provider = process.env.STORAGE_PROVIDER ?? "local_disk";
  if (provider === "r2") {
    return new R2StorageProvider({
      accountId: required("R2_ACCOUNT_ID"),
      accessKeyId: required("R2_ACCESS_KEY_ID"),
      secretAccessKey: required("R2_SECRET_ACCESS_KEY"),
      bucket: required("R2_BUCKET"),
    });
  }
  return new LocalDiskStorageProvider(process.env.STORAGE_LOCAL_DISK_ROOT ?? "./storage-local");
}

const redisUrl = process.env.REDIS_URL ?? "redis://localhost:6379";
const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });

const db = createDb(required("DATABASE_URL"));
const storage = createStorageProvider();

const worker = new Worker("program-publish", createProgramPublishProcessor(db, storage), { connection });
const codeProgramWorker = new Worker("code-program-publish", createCodeProgramPublishProcessor(db, storage), { connection });

worker.on("ready", () => {
  console.log("[worker] connected to Redis, listening on queue 'program-publish'");
});

worker.on("failed", (job, error) => {
  console.error(`[worker] job ${job?.id} failed:`, error);
});

worker.on("error", (error) => {
  console.error("[worker] error:", error);
});

codeProgramWorker.on("ready", () => {
  console.log("[worker] connected to Redis, listening on queue 'code-program-publish'");
});

codeProgramWorker.on("failed", (job, error) => {
  console.error(`[worker] job ${job?.id} failed:`, error);
});

codeProgramWorker.on("error", (error) => {
  console.error("[worker] error:", error);
});

process.on("SIGTERM", async () => {
  await Promise.all([worker.close(), codeProgramWorker.close()]);
  process.exit(0);
});
