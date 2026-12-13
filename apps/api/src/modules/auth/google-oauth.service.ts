import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { OAuth2Client } from "google-auth-library";
import type { AppConfig } from "../../config/configuration";

export interface GoogleProfile {
  sub: string;
  email: string;
  fullName: string;
}

/**
 * Échange OAuth2 (Authorization Code) géré directement avec `google-auth-library`,
 * sans Passport — cohérent avec le système de guards/JWT maison déjà en place
 * (ADR existants : pas de dépendance supplémentaire pour un seul flux).
 */
@Injectable()
export class GoogleOAuthService {
  private readonly client: OAuth2Client;

  constructor(private readonly config: ConfigService<AppConfig, true>) {
    const google = this.config.get("google", { infer: true });
    this.client = new OAuth2Client(google.clientId, google.clientSecret, google.redirectUri);
  }

  private assertConfigured(): void {
    if (!this.config.get("google", { infer: true }).configured) {
      throw new ServiceUnavailableException({
        error: {
          code: "GOOGLE_OAUTH_NOT_CONFIGURED",
          message: "Google sign-in is not configured on this server yet.",
        },
      });
    }
  }

  buildAuthUrl(state: string): string {
    this.assertConfigured();
    return this.client.generateAuthUrl({
      access_type: "online",
      scope: ["openid", "email", "profile"],
      state,
      prompt: "select_account",
    });
  }

  async exchangeCodeForProfile(code: string): Promise<GoogleProfile> {
    this.assertConfigured();
    const google = this.config.get("google", { infer: true });

    const { tokens } = await this.client.getToken(code);
    if (!tokens.id_token) {
      throw new ServiceUnavailableException({
        error: { code: "GOOGLE_OAUTH_FAILED", message: "Google did not return an ID token" },
      });
    }

    const ticket = await this.client.verifyIdToken({
      idToken: tokens.id_token,
      audience: google.clientId,
    });
    const payload = ticket.getPayload();

    if (!payload || !payload.sub || !payload.email || !payload.email_verified) {
      throw new ServiceUnavailableException({
        error: { code: "GOOGLE_OAUTH_FAILED", message: "Google account email is not verified" },
      });
    }

    return {
      sub: payload.sub,
      email: payload.email,
      fullName: payload.name ?? payload.email,
    };
  }
}
