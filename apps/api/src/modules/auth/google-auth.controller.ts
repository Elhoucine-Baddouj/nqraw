import { randomBytes } from "node:crypto";
import { Body, Controller, ConflictException, Get, HttpCode, Post, Query, Req, Res, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Request, Response } from "express";
import { studentGoogleCompleteSignupSchema } from "@bac/shared";
import type { AppConfig } from "../../config/configuration";
import { AuthService } from "./auth.service";
import { GoogleOAuthService } from "./google-oauth.service";
import { TokenService } from "./token.service";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ADMIN_SESSION_COOKIE, GOOGLE_OAUTH_STATE_COOKIE, STUDENT_SESSION_COOKIE } from "./auth.constants";

const STATE_COOKIE_MAX_AGE_MS = 10 * 60 * 1000;
const SESSION_COOKIE_MAX_AGE_MS = 12 * 60 * 60 * 1000;

function sessionCookieOptions(nodeEnv: string) {
  return {
    httpOnly: true,
    secure: nodeEnv === "production",
    sameSite: "lax" as const,
    maxAge: SESSION_COOKIE_MAX_AGE_MS,
    path: "/",
  };
}

/**
 * Flux OAuth Google pour les élèves uniquement — l'admin reste identifiants serveur
 * (séparation volontaire, cahier des charges §10). Toutes les réponses ici sont des
 * redirections de navigation top-level (pas du JSON) : Google et le navigateur en ont besoin.
 */
@Controller("api/v1/auth/student/google")
export class GoogleAuthController {
  constructor(
    private readonly googleOAuth: GoogleOAuthService,
    private readonly authService: AuthService,
    private readonly tokenService: TokenService,
    private readonly config: ConfigService<AppConfig, true>,
  ) {}

  private get webOrigin(): string {
    return this.config.get("webOrigin", { infer: true });
  }

  @Get()
  start(@Res() res: Response) {
    const state = randomBytes(24).toString("hex");
    res.cookie(GOOGLE_OAUTH_STATE_COOKIE, state, {
      httpOnly: true,
      secure: this.config.get("nodeEnv", { infer: true }) === "production",
      sameSite: "lax",
      maxAge: STATE_COOKIE_MAX_AGE_MS,
      path: "/",
    });
    res.redirect(this.googleOAuth.buildAuthUrl(state));
  }

  @Get("callback")
  async callback(
    @Query("code") code: string | undefined,
    @Query("state") state: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const expectedState = req.cookies?.[GOOGLE_OAUTH_STATE_COOKIE];
    res.clearCookie(GOOGLE_OAUTH_STATE_COOKIE, { path: "/" });

    if (!code || !state || !expectedState || state !== expectedState) {
      return res.redirect(`${this.webOrigin}/login?google_error=invalid_state`);
    }

    if (req.cookies?.[ADMIN_SESSION_COOKIE]) {
      return res.redirect(`${this.webOrigin}/login?google_error=admin_session_active`);
    }

    let profile;
    try {
      profile = await this.googleOAuth.exchangeCodeForProfile(code);
    } catch {
      return res.redirect(`${this.webOrigin}/login?google_error=exchange_failed`);
    }

    const nodeEnv = this.config.get("nodeEnv", { infer: true });

    let student = await this.authService.findStudentByGoogleSub(profile.sub);
    if (!student) {
      const existingByEmail = await this.authService.findStudentByGmail(profile.email);
      if (existingByEmail) {
        await this.authService.linkGoogleToStudent(existingByEmail.id, profile.sub);
        student = { ...existingByEmail, googleSub: profile.sub };
      }
    }

    if (student) {
      const token = this.authService.issueStudentSessionToken(student);
      res.cookie(STUDENT_SESSION_COOKIE, token, sessionCookieOptions(nodeEnv));
      return res.redirect(`${this.webOrigin}/home`);
    }

    const pendingToken = this.tokenService.signGooglePendingSignup({
      googleSub: profile.sub,
      email: profile.email,
      fullName: profile.fullName,
    });
    return res.redirect(
      `${this.webOrigin}/auth/google/callback?pendingToken=${encodeURIComponent(pendingToken)}`,
    );
  }

  @Post("complete-signup")
  @HttpCode(200)
  async completeSignup(
    @Body(new ZodValidationPipe(studentGoogleCompleteSignupSchema))
    body: {
      pendingToken: string;
      username: string;
      phoneNumber: string;
      filiere: "SM" | "PC" | "SVT";
    },
    @Res({ passthrough: true }) res: Response,
  ) {
    let pending;
    try {
      pending = this.tokenService.verifyGooglePendingSignup(body.pendingToken);
    } catch {
      throw new UnauthorizedException({
        error: { code: "PENDING_SIGNUP_EXPIRED", message: "Google sign-up session expired, please try again" },
      });
    }

    const nodeEnv = this.config.get("nodeEnv", { infer: true });
    const alreadyLinked = await this.authService.findStudentByGoogleSub(pending.googleSub);
    if (alreadyLinked) {
      const token = this.authService.issueStudentSessionToken(alreadyLinked);
      res.cookie(STUDENT_SESSION_COOKIE, token, sessionCookieOptions(nodeEnv));
      return {
        id: alreadyLinked.id,
        fullName: alreadyLinked.fullName,
        filiere: alreadyLinked.filiere,
        emailVerified: Boolean(alreadyLinked.emailVerifiedAt),
      };
    }

    if (await this.authService.isUsernameTaken(body.username)) {
      throw new ConflictException({
        error: { code: "USERNAME_TAKEN", message: "This username is already taken" },
      });
    }

    const student = await this.authService.createStudentFromGoogleSignup({
      googleSub: pending.googleSub,
      gmail: pending.email,
      fullName: pending.fullName,
      username: body.username,
      phoneNumber: body.phoneNumber,
      filiere: body.filiere,
    });

    const token = this.authService.issueStudentSessionToken(student);
    res.cookie(STUDENT_SESSION_COOKIE, token, sessionCookieOptions(nodeEnv));
    return {
      id: student.id,
      fullName: student.fullName,
      filiere: student.filiere,
      emailVerified: Boolean(student.emailVerifiedAt),
    };
  }
}
