import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { StudentSpaceController } from "./student-space.controller";
import { StudentSpaceService } from "./student-space.service";

@Module({
  imports: [AuthModule],
  controllers: [StudentSpaceController],
  providers: [StudentSpaceService],
})
export class StudentSpaceModule {}
