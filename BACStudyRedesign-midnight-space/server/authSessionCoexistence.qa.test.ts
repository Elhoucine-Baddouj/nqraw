import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { StudentIdentity, User } from "../drizzle/schema";

const dbMocks = vi.hoisted(() => ({
  getUserByOpenId: vi.fn(),
  getStudentSessionIdentity: vi.fn(),
}));

vi.mock("./db", async importOriginal => {
  const actual = await importOriginal<typeof import("./db")>();
  return {
    ...actual,
    getUserByOpenId: dbMocks.getUserByOpenId,
    getStudentSessionIdentity: dbMocks.getStudentSessionIdentity,
  };
});

vi.mock("./_core/env", () => ({
  ENV: {
    cookieSecret: "qa-role-coexistence-secret-with-more-than-32-bytes",
    ownerOpenId: "qa-owner-profile",
  },
}));

vi.mock("./_core/sdk", () => ({ sdk: { authenticateRequest: vi.fn().mockResolvedValue(null) } }));

import { createContext } from "./_core/context";
import { appRouter } from "./routers";
import { createProgramAdminToken, PROGRAM_ADMIN_COOKIE } from "./programAdminAuth";
import { createStudentSessionToken, STUDENT_COOKIE } from "./studentAuth";

const now = new Date("2026-01-01T00:00:00Z");
const ownerProfile: User = {
  id: 9,
  openId: "qa-owner-profile",
  name: "QA Administrator",
  email: "qa.admin@example.test",
  loginMethod: "oauth",
  role: "user",
  createdAt: now,
  updatedAt: now,
  lastSignedIn: now,
};
const studentProfile: StudentIdentity = {
  id: 41,
  username: "qa.student",
  fullName: "QA Student",
  email: "qa.student@example.test",
  phoneNumber: "+212612345678",
  filiere: "SM",
  createdAt: now,
  updatedAt: now,
  lastSignedIn: now,
};

function contextOptions(cookie: string) {
  return {
    req: { protocol: "https", headers: { cookie, "x-forwarded-proto": "https" } } as never,
    res: { cookie: vi.fn(), clearCookie: vi.fn() } as never,
    info: {} as never,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("PROGRAM_ADMIN_USERNAME", "qa.admin");
  dbMocks.getUserByOpenId.mockResolvedValue(ownerProfile);
  dbMocks.getStudentSessionIdentity.mockImplementation(async (id: number, sessionVersion: number) =>
    id === studentProfile.id && sessionVersion === 3 ? studentProfile : undefined,
  );
});

afterEach(() => vi.unstubAllEnvs());

describe("signed admin and student cookie coexistence QA", () => {
  it("keeps each signed session on its own identity and endpoint when both cookies are present", async () => {
    const [adminToken, studentToken] = await Promise.all([
      createProgramAdminToken(),
      createStudentSessionToken(studentProfile.id, 3),
    ]);
    const cookieHeader = `${PROGRAM_ADMIN_COOKIE}=${adminToken}; ${STUDENT_COOKIE}=${studentToken}`;
    const context = await createContext(contextOptions(cookieHeader));

    expect(context.user).toMatchObject({ id: ownerProfile.id, role: "admin", name: ownerProfile.name });
    expect(context.student).toMatchObject({ id: studentProfile.id, username: studentProfile.username });
    expect(dbMocks.getStudentSessionIdentity).toHaveBeenCalledWith(studentProfile.id, 3);

    const caller = appRouter.createCaller(context);
    const [adminIdentity, studentIdentity] = await Promise.all([caller.auth.me(), caller.students.me()]);
    expect(adminIdentity).toMatchObject({ id: ownerProfile.id, role: "admin", name: ownerProfile.name });
    expect(studentIdentity).toMatchObject({
      id: studentProfile.id,
      username: studentProfile.username,
      fullName: studentProfile.fullName,
      email: studentProfile.email,
      filiere: studentProfile.filiere,
      role: "student",
    });
    expect(studentIdentity.id).not.toBe(adminIdentity?.id);
    expect(Object.keys(studentIdentity).some(key => /password|hash|openId/i.test(key))).toBe(false);
  });
});
