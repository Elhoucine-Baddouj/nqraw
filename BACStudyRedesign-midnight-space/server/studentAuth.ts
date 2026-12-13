import { parse as parseCookieHeader } from "cookie";
import type { CookieOptions, Request } from "express";
import { randomBytes, randomInt } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import { ENV } from "./_core/env";
import { getStudentSessionIdentity } from "./db";
import type { StudentIdentity } from "../drizzle/schema";
import { previewDemoStudentAuthEnabled } from "./previewDemoAuth";

export const STUDENT_COOKIE = "bac_student_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 12;
const PREVIEW_SESSION_SECRET = new Uint8Array(randomBytes(32));

function secretKey() {
  if (!ENV.cookieSecret) throw new Error("Student session secret is not configured.");
  return new TextEncoder().encode(ENV.cookieSecret);
}

export async function createStudentSessionToken(studentId: number, sessionVersion: number) {
  return new SignJWT({ scope: "bac-student", sessionVersion })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(String(studentId))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(secretKey());
}

function previewStudentIdentity(id: number, username: string): StudentIdentity {
  const now = new Date();
  return {
    id,
    username,
    fullName: username,
    email: "",
    phoneNumber: "",
    filiere: "SM",
    createdAt: new Date(0),
    updatedAt: new Date(0),
    lastSignedIn: now,
  };
}

export async function createPreviewDemoStudentSession(username: string) {
  if (!previewDemoStudentAuthEnabled()) {
    throw new Error("Preview demo student sign-in is not enabled.");
  }
  const id = -1 - randomInt(1, 2_000_000_000);
  const token = await new SignJWT({ scope: "bac-preview-student", username })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(String(id))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(PREVIEW_SESSION_SECRET);
  return { token, student: previewStudentIdentity(id, username) };
}

export async function authenticateStudentRequest(req: Request): Promise<StudentIdentity | null> {
  const cookieToken = parseCookieHeader(req.headers.cookie ?? "")[STUDENT_COOKIE];
  const previewEnabled = previewDemoStudentAuthEnabled();
  const previewHeader = req.headers["x-preview-student-token"];
  const previewToken = typeof previewHeader === "string" ? previewHeader : undefined;
  const token = cookieToken ?? (previewEnabled ? previewToken : undefined);
  if (!token) return null;

  if (previewEnabled) {
    try {
      const { payload } = await jwtVerify(token, PREVIEW_SESSION_SECRET, { algorithms: ["HS256"] });
      const id = Number(payload.sub);
      const username = typeof payload.username === "string" ? payload.username : "";
      if (
        payload.scope === "bac-preview-student" &&
        Number.isSafeInteger(id) &&
        id < 0 &&
        /^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?$/.test(username) &&
        username.length >= 3 &&
        username.length <= 32
      ) {
        return previewStudentIdentity(id, username);
      }
    } catch {
      // Fall through to normal database-backed student authentication.
    }
  }
  if (!cookieToken) return null;

  let studentId: number;
  let sessionVersion: number;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    studentId = Number(payload.sub);
    sessionVersion = Number(payload.sessionVersion);
    if (
      payload.scope !== "bac-student" ||
      !Number.isSafeInteger(studentId) ||
      studentId <= 0 ||
      !Number.isSafeInteger(sessionVersion) ||
      sessionVersion < 0
    ) {
      return null;
    }
  } catch {
    return null;
  }

  try {
    return (await getStudentSessionIdentity(studentId, sessionVersion)) ?? null;
  } catch {
    return null;
  }
}

export function studentCookieOptions(req: Request): CookieOptions {
  const forwardedProto = req.headers["x-forwarded-proto"];
  const secure = req.protocol === "https" ||
    (Array.isArray(forwardedProto)
      ? forwardedProto
      : forwardedProto?.split(",") ?? []).some(value => value.trim().toLowerCase() === "https");
  return {
    httpOnly: true,
    path: "/",
    // HTTPS Preview is embedded cross-site; server-side API mutation origin checks provide CSRF protection.
    sameSite: secure ? "none" : "lax",
    secure,
    maxAge: SESSION_DURATION_SECONDS * 1000,
  };
}
