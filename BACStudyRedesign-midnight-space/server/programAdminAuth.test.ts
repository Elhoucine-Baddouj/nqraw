import { afterEach, describe, expect, it, vi } from "vitest";
import { randomBytes } from "node:crypto";
import { isAdministrator, programAdminConfigurationError, programAdminCookieOptions, validProgramAdminCredentials } from "./programAdminAuth";

afterEach(() => vi.unstubAllEnvs());

describe("program administrator credentials", () => {
  it("accepts only the configured server-side credentials", () => {
    const password = randomBytes(32).toString("hex");
    const configured = { username: "Mouad", password };
    expect(validProgramAdminCredentials("Mouad", password, configured)).toBe(true);
    expect(validProgramAdminCredentials("mouad", password, configured)).toBe(false);
    expect(validProgramAdminCredentials("Mouad", "wrong", configured)).toBe(false);
  });

  it("refuses administrator access when credentials are not configured", () => {
    vi.stubEnv("PROGRAM_ADMIN_USERNAME", "");
    vi.stubEnv("PROGRAM_ADMIN_PASSWORD", "");
    expect(validProgramAdminCredentials("Mouad", "anything")).toBe(false);
  });

  it("distinguishes missing admin credentials and signing configuration", () => {
    vi.stubEnv("PROGRAM_ADMIN_USERNAME", "");
    vi.stubEnv("PROGRAM_ADMIN_PASSWORD", "");
    vi.stubEnv("MANUS_JWT_SECRET", "");
    vi.stubEnv("JWT_SECRET", "");
    expect(programAdminConfigurationError()).toContain("PROGRAM_ADMIN_USERNAME");

    vi.stubEnv("PROGRAM_ADMIN_USERNAME", "Mouad");
    vi.stubEnv("PROGRAM_ADMIN_PASSWORD", "configured-password");
    expect(programAdminConfigurationError()).toContain("MANUS_JWT_SECRET");

    vi.stubEnv("MANUS_JWT_SECRET", "configured-signing-secret");
    expect(programAdminConfigurationError()).toBeNull();
  });

  it("accepts an explicit administrator role", () => {
    expect(isAdministrator({ role: "admin", openId: "student-1" })).toBe(true);
    expect(isAdministrator({ role: "user", openId: "student-1" })).toBe(false);
  });
});

describe("program administrator cookie options", () => {
  it("allows the administrator cookie in the HTTPS Preview iframe", () => {
    const request = { protocol: "http", headers: { "x-forwarded-proto": "https" } } as any;
    expect(programAdminCookieOptions(request)).toMatchObject({ secure: true, sameSite: "none" });
  });

  it("keeps plain-HTTP local development usable", () => {
    const request = { protocol: "http", headers: {} } as any;
    expect(programAdminCookieOptions(request)).toMatchObject({ secure: false, sameSite: "lax" });
  });
});
