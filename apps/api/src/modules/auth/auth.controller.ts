import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UnprocessableEntityException,
  UseGuards,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { ConfigService } from "@nestjs/config";
import {
  adminLoginSchema,
  studentCreateSchema,
  studentForgotPasswordSchema,
  studentLoginSchema,
  studentResetPasswordSchema,
  type StudentCreateInput,
  type StudentForgotPasswordInput,
  type StudentResetPasswordInput,
} from "@bac/shared";
import type { AppConfig } from "../../config/configuration";
import { AuthService } from "./auth.service";
import { MailService } from "../mail/mail.service";
import { ADMIN_SESSION_COOKIE, STUDENT_SESSION_COOKIE } from "./auth.constants";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { StudentAuthGuard } from "./guards/student-auth.guard";
import { AdminAuthGuard } from "./guards/admin-auth.guard";
import { CurrentStudentId } from "./decorators/current-student.decorator";
import { CurrentAdminId } from "./decorators/current-admin.decorator";

const SESSION_COOKIE_MAX_AGE_MS = 12 * 60 * 60 * 1000;

function cookieOptions(nodeEnv: string) {
  return {
    httpOnly: true,
    secure: nodeEnv === "production",
    sameSite: "lax" as const,
    maxAge: SESSION_COOKIE_MAX_AGE_MS,
    path: "/",
  };
}

@Controller("api/v1/auth")
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly mailService: MailService,
    private readonly config: ConfigService<AppConfig, true>,
  ) {}

  @Post("student/login")
  @HttpCode(200)
  async studentLogin(
    @Body(new ZodValidationPipe(studentLoginSchema)) body: { username: string; password: string },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { token, student } = await this.authService.studentLogin(body.username, body.password, {
      adminSessionActive: Boolean(req.cookies?.[ADMIN_SESSION_COOKIE]),
    });

    res.cookie(STUDENT_SESSION_COOKIE, token, cookieOptions(process.env.NODE_ENV ?? "development"));
    return { id: student.id, fullName: student.fullName, filiere: student.filiere };
  }

  @Post("student/signup")
  @HttpCode(201)
  async studentSignup(
    @Body(new ZodValidationPipe(studentCreateSchema)) body: StudentCreateInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { token, student } = await this.authService.studentSignup(body, {
      adminSessionActive: Boolean(req.cookies?.[ADMIN_SESSION_COOKIE]),
    });

    res.cookie(STUDENT_SESSION_COOKIE, token, cookieOptions(process.env.NODE_ENV ?? "development"));
    return { id: student.id, fullName: student.fullName, filiere: student.filiere };
  }

  @Post("student/password/forgot")
  @HttpCode(200)
  async forgotPassword(@Body(new ZodValidationPipe(studentForgotPasswordSchema)) body: StudentForgotPasswordInput) {
    const token = await this.authService.createPasswordResetTokenForGmail(body.gmail);
    const nodeEnv = this.config.get("nodeEnv", { infer: true });
    const smtpConfigured = this.config.get("smtp", { infer: true }).configured;

    let devResetUrl: string | undefined;
    if (token) {
      const webOrigin = this.config.get("webOrigin", { infer: true });
      const resetUrl = `${webOrigin}/reset-password?token=${encodeURIComponent(token)}`;
      await this.mailService.sendPasswordResetEmail(body.gmail, resetUrl);
      if (nodeEnv !== "production" && !smtpConfigured) {
        devResetUrl = resetUrl;
      }
    }

    // Réponse identique que le compte existe ou non — pas d'énumération de comptes par Gmail.
    return {
      message: "If an account exists for this address, a password reset link has been sent.",
      ...(devResetUrl ? { devResetUrl } : {}),
    };
  }

  @Post("student/password/reset")
  @HttpCode(200)
  async resetPassword(@Body(new ZodValidationPipe(studentResetPasswordSchema)) body: StudentResetPasswordInput) {
    await this.authService.resetPasswordWithToken(body.token, body.newPassword);
    return { ok: true };
  }

  @Post("student/logout")
  @HttpCode(204)
  async studentLogout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(STUDENT_SESSION_COOKIE, { path: "/" });
  }

  @Get("student/me")
  @UseGuards(StudentAuthGuard)
  async studentMe(@CurrentStudentId() studentId: string) {
    const student = await this.authService.getStudentById(studentId);
    if (!student) {
      throw new UnprocessableEntityException({ error: { code: "PROFILE_INCOMPLETE", message: "Profile incomplete" } });
    }
    if (!student.fullName || !student.filiere) {
      throw new UnprocessableEntityException({ error: { code: "PROFILE_INCOMPLETE", message: "Profile incomplete" } });
    }
    return { id: student.id, fullName: student.fullName, filiere: student.filiere };
  }

  @Post("admin/login")
  @HttpCode(200)
  async adminLogin(
    @Body(new ZodValidationPipe(adminLoginSchema)) body: { username: string; password: string },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { token, admin } = await this.authService.adminLogin(body.username, body.password, {
      studentSessionActive: Boolean(req.cookies?.[STUDENT_SESSION_COOKIE]),
    });

    res.cookie(ADMIN_SESSION_COOKIE, token, cookieOptions(process.env.NODE_ENV ?? "development"));
    return { id: admin.id, username: admin.username };
  }

  @Post("admin/logout")
  @HttpCode(204)
  async adminLogout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(ADMIN_SESSION_COOKIE, { path: "/" });
  }

  @Get("admin/me")
  @UseGuards(AdminAuthGuard)
  async adminMe(@CurrentAdminId() adminId: string) {
    const admin = await this.authService.getAdminById(adminId);
    return { id: admin!.id, username: admin!.username };
  }
}
