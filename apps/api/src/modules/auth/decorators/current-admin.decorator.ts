import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { AuthenticatedAdminRequest } from "../guards/admin-auth.guard";

/** À utiliser uniquement sur une route protégée par AdminAuthGuard. */
export const CurrentAdminId = createParamDecorator((_data: unknown, ctx: ExecutionContext): string => {
  const request = ctx.switchToHttp().getRequest<AuthenticatedAdminRequest>();
  return request.adminId;
});
