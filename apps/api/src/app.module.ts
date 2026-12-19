import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { APP_GUARD } from "@nestjs/core";
import { loadConfig } from "./config/configuration";
import { DatabaseModule } from "./database/database.module";
import { StorageModule } from "./modules/storage/storage.module";
import { MailModule } from "./modules/mail/mail.module";
import { AuthModule } from "./modules/auth/auth.module";
import { ProgramModule } from "./modules/program/program.module";
import { StudentsModule } from "./modules/students/students.module";
import { StudentSpaceModule } from "./modules/student-space/student-space.module";
import { NewsModule } from "./modules/news/news.module";
import { AssistantModule } from "./modules/assistant/assistant.module";
import { ContactModule } from "./modules/contact/contact.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [loadConfig] }),
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 100 }],
    }),
    DatabaseModule,
    StorageModule,
    MailModule,
    AuthModule,
    ProgramModule,
    StudentsModule,
    StudentSpaceModule,
    NewsModule,
    AssistantModule,
    ContactModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
