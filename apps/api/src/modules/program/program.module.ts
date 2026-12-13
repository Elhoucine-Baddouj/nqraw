import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { ProgramController } from "./program.controller";
import { AdminProgramController } from "./admin-program.controller";
import { ProgramService } from "./program.service";
import { ProgramQueueService } from "./program-queue.service";

@Module({
  imports: [AuthModule],
  controllers: [ProgramController, AdminProgramController],
  providers: [ProgramService, ProgramQueueService],
})
export class ProgramModule {}
