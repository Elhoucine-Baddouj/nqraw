import { type CanActivate, type ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import type { Request } from "express";
import { AuthService } from "../auth.service";
import { ADMIN_SESSION_COOKIE } from "../auth.constants";
import { TokenService } from "../token.service";

export interface AuthenticatedAdminRequest extends Request {
  adminId: string;
}

/**
 * Équivalent de StudentAuthGuard pour les routes admin. Appliqué explicitement sur CHAQUE
 * route admin (y compris en lecture) — jamais seulement un masquage côté client
 * (SECURITY_ARCHITECTURE.md §4).
 */
@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(
    private readonly tokenService: TokenService,
    private readonly authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedAdminRequest>();
    const rawToken: string | undefined = request.cookies?.[ADMIN_SESSION_COOKIE];

    if (!rawToken) {
      throw new UnauthorizedException({ error: { code: "NOT_AUTHENTICATED", message: "No admin session" } });
    }

    let payload;
    try {
      payload = this.tokenService.verify(rawToken);
    } catch {
      throw new UnauthorizedException({ error: { code: "INVALID_SESSION", message: "Session token invalid or expired" } });
    }

    if (payload.role !== "admin") {
      throw new UnauthorizedException({ error: { code: "INVALID_SESSION", message: "Wrong session role" } });
    }

    const admin = await this.authService.getAdminById(payload.sub);
    if (!admin || admin.sessionVersion !== payload.sessionVersion) {
      throw new UnauthorizedException({ error: { code: "SESSION_REVOKED", message: "Session has been revoked" } });
    }

    request.adminId = admin.id;
    return true;
  }
}
