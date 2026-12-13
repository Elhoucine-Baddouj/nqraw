import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { GoogleAuthController } from "./google-auth.controller";
import { AuthService } from "./auth.service";
import { TokenService } from "./token.service";
import { GoogleOAuthService } from "./google-oauth.service";
import { StudentAuthGuard } from "./guards/student-auth.guard";
import { AdminAuthGuard } from "./guards/admin-auth.guard";

@Module({
  controllers: [AuthController, GoogleAuthController],
  providers: [AuthService, TokenService, GoogleOAuthService, StudentAuthGuard, AdminAuthGuard],
  exports: [AuthService, TokenService, StudentAuthGuard, AdminAuthGuard],
})
export class AuthModule {}
