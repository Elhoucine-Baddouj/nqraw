import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Queue } from "bullmq";
import IORedis from "ioredis";
import type { ProgramPublishJobData } from "@bac/shared";
import type { AppConfig } from "../../config/configuration";

/** Producteur BullMQ côté API — le worker consomme la même queue "program-publish" (ADR-0008). */
@Injectable()
export class ProgramQueueService implements OnModuleDestroy {
  private readonly connection: IORedis;
  private readonly queue: Queue<ProgramPublishJobData>;

  constructor(config: ConfigService<AppConfig, true>) {
    this.connection = new IORedis(config.get("redisUrl", { infer: true }), { maxRetriesPerRequest: null });
    this.queue = new Queue<ProgramPublishJobData>("program-publish", { connection: this.connection });
  }

  /** jobId = programVersionId : le statut du job se lit directement sur program_versions, pas sur l'état BullMQ. */
  async enqueuePublish(data: ProgramPublishJobData): Promise<string> {
    await this.queue.add("publish", data, { jobId: data.programVersionId });
    return data.programVersionId;
  }

  async onModuleDestroy() {
    await this.queue.close();
    this.connection.disconnect();
  }
}
