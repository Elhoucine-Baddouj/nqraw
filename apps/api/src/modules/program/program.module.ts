import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { ProgramController } from "./program.controller";
import { AdminProgramController } from "./admin-program.controller";
import { ProgramService } from "./program.service";
import { ProgramQueueService } from "./program-queue.service";
import { CodeProgramController } from "./code-program.controller";
import { AdminCodeProgramController } from "./admin-code-program.controller";
import { CodeProgramService } from "./code-program.service";
import { CodeProgramQueueService } from "./code-program-queue.service";

@Module({
  imports: [AuthModule],
  controllers: [ProgramController, AdminProgramController, CodeProgramController, AdminCodeProgramController],
  providers: [ProgramService, ProgramQueueService, CodeProgramService, CodeProgramQueueService],
})
export class ProgramModule {}
