import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import jwt from "jsonwebtoken";
import { SESSION_DURATION_HOURS } from "@bac/shared";
import type { AppConfig } from "../../config/configuration";
import {
  EMAIL_VERIFICATION_PENDING_TTL_SECONDS,
  GOOGLE_PENDING_SIGNUP_TTL_SECONDS,
  PASSWORD_RESET_TTL_SECONDS,
  type EmailVerificationPendingPayload,
  type GooglePendingSignupPayload,
  type PasswordResetPayload,
  type SessionTokenPayload,
} from "./auth.constants";

@Injectable()
export class TokenService {
  constructor(private readonly config: ConfigService<AppConfig, true>) {}

  private get secret(): string {
    return this.config.get("sessionSigningSecret", { infer: true });
  }

  sign(payload: SessionTokenPayload): string {
    return jwt.sign(payload, this.secret, {
      expiresIn: SESSION_DURATION_HOURS * 60 * 60,
    });
  }

  verify(token: string): SessionTokenPayload {
    return jwt.verify(token, this.secret) as SessionTokenPayload;
  }

  signGooglePendingSignup(payload: Omit<GooglePendingSignupPayload, "purpose">): string {
    const fullPayload: GooglePendingSignupPayload = { ...payload, purpose: "google_pending_signup" };
    return jwt.sign(fullPayload, this.secret, { expiresIn: GOOGLE_PENDING_SIGNUP_TTL_SECONDS });
  }

  verifyGooglePendingSignup(token: string): GooglePendingSignupPayload {
    const payload = jwt.verify(token, this.secret) as GooglePendingSignupPayload;
    if (payload.purpose !== "google_pending_signup") {
      throw new Error("Not a Google pending-signup token");
    }
    return payload;
  }

  signPasswordReset(payload: Omit<PasswordResetPayload, "purpose">): string {
    const fullPayload: PasswordResetPayload = { ...payload, purpose: "password_reset" };
    return jwt.sign(fullPayload, this.secret, { expiresIn: PASSWORD_RESET_TTL_SECONDS });
  }

  verifyPasswordReset(token: string): PasswordResetPayload {
    const payload = jwt.verify(token, this.secret) as PasswordResetPayload;
    if (payload.purpose !== "password_reset") {
      throw new Error("Not a password-reset token");
    }
    return payload;
  }

  signEmailVerificationPending(payload: Omit<EmailVerificationPendingPayload, "purpose">): string {
    const fullPayload: EmailVerificationPendingPayload = { ...payload, purpose: "email_verification_pending" };
    return jwt.sign(fullPayload, this.secret, { expiresIn: EMAIL_VERIFICATION_PENDING_TTL_SECONDS });
  }

  verifyEmailVerificationPending(token: string): EmailVerificationPendingPayload {
    const payload = jwt.verify(token, this.secret) as EmailVerificationPendingPayload;
    if (payload.purpose !== "email_verification_pending") {
      throw new Error("Not an email-verification-pending token");
    }
    return payload;
  }
}
