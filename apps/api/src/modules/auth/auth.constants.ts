export const STUDENT_SESSION_COOKIE = "sid_student";
export const ADMIN_SESSION_COOKIE = "sid_admin";

export interface SessionTokenPayload {
  sub: string;
  role: "student" | "admin";
  sessionVersion: number;
}
