import { parse as parseCookieHeader } from "cookie";
import { timingSafeEqual } from "node:crypto";
import type { CookieOptions, Request } from "express";
import { jwtVerify, SignJWT } from "jose";
import { ENV } from "./_core/env";

export const PROGRAM_ADMIN_COOKIE = "nqraw_program_admin";
const SESSION_DURATION_SECONDS = 60 * 60 * 12;

type AdministratorIdentity = { role?: string | null; openId?: string | null };
type ProgramAdminCredentials = { username: string; password: string };

export function isAdministrator(user: AdministratorIdentity | null | undefined): user is AdministratorIdentity {
  return Boolean(user && (user.role === "admin" || user.openId === ENV.ownerOpenId));
}

function configuredCredentials(): ProgramAdminCredentials {
  return {
    username: process.env.PROGRAM_ADMIN_USERNAME ?? "",
    password: process.env.PROGRAM_ADMIN_PASSWORD ?? "",
  };
}

export function programAdminConfigurationError(): string | null {
  const credentials = configuredCredentials();
  if (!credentials.username || !credentials.password) {
    return "Administrator sign-in is not configured. Set PROGRAM_ADMIN_USERNAME and PROGRAM_ADMIN_PASSWORD in the server environment.";
  }
  if (!process.env.MANUS_JWT_SECRET && !process.env.JWT_SECRET) {
    return "Administrator session signing is not configured. Set MANUS_JWT_SECRET or JWT_SECRET in the server environment.";
  }
  return null;
}

export function validProgramAdminCredentials(
  username: string,
  password: string,
  configured: ProgramAdminCredentials = configuredCredentials(),
) {
  if (!configured.username || !configured.password || username !== configured.username) return false;
  const candidate = Buffer.from(password);
  const expected = Buffer.from(configured.password);
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

function secretKey() {
  if (!ENV.cookieSecret) throw new Error("Administrator session secret is not configured.");
  return new TextEncoder().encode(ENV.cookieSecret);
}

export async function createProgramAdminToken() {
  const { username } = configuredCredentials();
  if (!username) throw new Error("Administrator login is not configured.");
  return new SignJWT({ scope: "program-admin", username })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(secretKey());
}

export async function isProgramAdminRequest(req: Request) {
  const token = parseCookieHeader(req.headers.cookie ?? "")[PROGRAM_ADMIN_COOKIE];
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    return payload.scope === "program-admin" && payload.username === configuredCredentials().username;
  } catch {
    return false;
  }
}

export function programAdminCookieOptions(req: Request): CookieOptions {
  const forwardedProto = req.headers["x-forwarded-proto"];
  const secure = req.protocol === "https" ||
    (Array.isArray(forwardedProto)
      ? forwardedProto
      : forwardedProto?.split(",") ?? []).some(value => value.trim().toLowerCase() === "https");
  return {
    httpOnly: true,
    path: "/",
    sameSite: secure ? "none" : "lax",
    secure,
    maxAge: SESSION_DURATION_SECONDS * 1000,
  };
}
