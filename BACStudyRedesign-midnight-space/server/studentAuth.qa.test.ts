import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { StudentIdentity } from "../drizzle/schema";

const dbMocks = vi.hoisted(() => ({ getStudentSessionIdentity: vi.fn() }));

vi.mock("./db", async importOriginal => {
  const actual = await importOriginal<typeof import("./db")>();
  return { ...actual, getStudentSessionIdentity: dbMocks.getStudentSessionIdentity };
});

vi.mock("./_core/env", () => ({ ENV: { cookieSecret: "student-auth-qa-secret-value" } }));

import { authenticateStudentRequest, createStudentSessionToken, STUDENT_COOKIE } from "./studentAuth";

const profile: StudentIdentity = {
  id: 41,
  username: "qa.student",
  fullName: "QA Student",
  email: "qa.student@example.test",
  phoneNumber: "+12025550101",
  filiere: "SM",
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
  lastSignedIn: new Date("2026-01-01T00:00:00Z"),
};

function requestWithCookie(token: string) {
  return { headers: { cookie: `${STUDENT_COOKIE}=${token}` } } as never;
}

beforeEach(() => vi.clearAllMocks());

describe("student session invalidation QA", () => {
  it("rejects a previously issued token when the account credential version changes or is deleted", async () => {
    let currentVersion: number | null = 0;
    dbMocks.getStudentSessionIdentity.mockImplementation(async (id: number, version: number) =>
      id === profile.id && version === currentVersion ? profile : undefined,
    );
    const token = await createStudentSessionToken(profile.id, 0);

    await expect(authenticateStudentRequest(requestWithCookie(token))).resolves.toEqual(profile);
    currentVersion = 1;
    await expect(authenticateStudentRequest(requestWithCookie(token))).resolves.toBeNull();
    currentVersion = null;
    await expect(authenticateStudentRequest(requestWithCookie(token))).resolves.toBeNull();
  });

  it("keeps password-version increment and account deletion in the persistence implementation", () => {
    const source = readFileSync(new URL("./db.ts", import.meta.url), "utf8");
    expect(source).toContain("sessionVersion: sql`${students.sessionVersion} + 1`");
    expect(source).toContain("await db.delete(students).where(eq(students.id, id))");
  });
});
