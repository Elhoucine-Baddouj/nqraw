import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { AuthenticatedStudentRequest } from "../guards/student-auth.guard";

/** À utiliser uniquement sur une route protégée par StudentAuthGuard. */
export const CurrentStudentId = createParamDecorator((_data: unknown, ctx: ExecutionContext): string => {
  const request = ctx.switchToHttp().getRequest<AuthenticatedStudentRequest>();
  return request.studentId;
});
