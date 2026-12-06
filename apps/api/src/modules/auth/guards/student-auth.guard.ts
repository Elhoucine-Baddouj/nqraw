import { type CanActivate, type ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import type { Request } from "express";
import { AuthService } from "../auth.service";
import { STUDENT_SESSION_COOKIE } from "../auth.constants";
import { TokenService } from "../token.service";

export interface AuthenticatedStudentRequest extends Request {
  studentId: string;
}

/**
 * Vérifie le cookie de session élève ET revalide `sessionVersion` contre la base à chaque
 * requête — c'est ce mécanisme qui implémente "le changement de mot de passe invalide les
 * anciennes versions de session" sans table de sessions dédiée (DATABASE_DESIGN.md §4.2).
 */
@Injectable()
export class StudentAuthGuard implements CanActivate {
  constructor(
    private readonly tokenService: TokenService,
    private readonly authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedStudentRequest>();
    const rawToken: string | undefined = request.cookies?.[STUDENT_SESSION_COOKIE];

    if (!rawToken) {
      throw new UnauthorizedException({ error: { code: "NOT_AUTHENTICATED", message: "No student session" } });
    }

    let payload;
    try {
      payload = this.tokenService.verify(rawToken);
    } catch {
      throw new UnauthorizedException({ error: { code: "INVALID_SESSION", message: "Session token invalid or expired" } });
    }

    if (payload.role !== "student") {
      throw new UnauthorizedException({ error: { code: "INVALID_SESSION", message: "Wrong session role" } });
    }

    const student = await this.authService.getStudentById(payload.sub);
    if (!student || student.sessionVersion !== payload.sessionVersion) {
      throw new UnauthorizedException({ error: { code: "SESSION_REVOKED", message: "Session has been revoked" } });
    }

    request.studentId = student.id;
    return true;
  }
}
