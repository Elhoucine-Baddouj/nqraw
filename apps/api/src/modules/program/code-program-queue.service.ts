import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Queue } from "bullmq";
import IORedis from "ioredis";
import type { CodeProgramPublishJobData } from "@bac/shared";
import type { AppConfig } from "../../config/configuration";

/** Producteur BullMQ côté API — le worker consomme la même queue "code-program-publish" (cf. program-queue.service.ts). */
@Injectable()
export class CodeProgramQueueService implements OnModuleDestroy {
  private readonly connection: IORedis;
  private readonly queue: Queue<CodeProgramPublishJobData>;

  constructor(config: ConfigService<AppConfig, true>) {
    this.connection = new IORedis(config.get("redisUrl", { infer: true }), { maxRetriesPerRequest: null });
    this.queue = new Queue<CodeProgramPublishJobData>("code-program-publish", { connection: this.connection });
  }

  async enqueuePublish(data: CodeProgramPublishJobData): Promise<string> {
    await this.queue.add("publish", data, { jobId: data.codeProgramVersionId });
    return data.codeProgramVersionId;
  }

  async onModuleDestroy() {
    await this.queue.close();
    this.connection.disconnect();
  }
}
