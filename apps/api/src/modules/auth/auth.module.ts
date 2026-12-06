import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { TokenService } from "./token.service";
import { StudentAuthGuard } from "./guards/student-auth.guard";
import { AdminAuthGuard } from "./guards/admin-auth.guard";

@Module({
  controllers: [AuthController],
  providers: [AuthService, TokenService, StudentAuthGuard, AdminAuthGuard],
  exports: [AuthService, TokenService, StudentAuthGuard, AdminAuthGuard],
})
export class AuthModule {}
