import { Worker } from "bullmq";
import IORedis from "ioredis";

const redisUrl = process.env.REDIS_URL ?? "redis://localhost:6379";
const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });

/**
 * Processeur placeholder — le pipeline réel d'extraction/validation/publication ZIP
 * (ADR-0008, SOFTWARE_ARCHITECTURE.md §4) arrive en Phase 1 de IMPLEMENTATION_ROADMAP.md.
 * Ce squelette prouve seulement que le worker démarre comme processus séparé de l'API.
 */
const worker = new Worker(
  "program-publish",
  async (job) => {
    console.log(`[worker] received job ${job.id} of type ${job.name} (not yet implemented)`);
  },
  { connection },
);

worker.on("ready", () => {
  console.log("[worker] connected to Redis, listening on queue 'program-publish'");
});

worker.on("error", (error) => {
  console.error("[worker] error:", error);
});

process.on("SIGTERM", async () => {
  await worker.close();
  process.exit(0);
});
