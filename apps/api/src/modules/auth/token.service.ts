import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import jwt from "jsonwebtoken";
import { SESSION_DURATION_HOURS } from "@bac/shared";
import type { AppConfig } from "../../config/configuration";
import type { SessionTokenPayload } from "./auth.constants";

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
}
