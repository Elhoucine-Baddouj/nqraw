import { beforeEach, describe, expect, it, vi } from "vitest";
import { COOKIE_NAME } from "@shared/const";
import type { Student, StudentIdentity, User } from "../drizzle/schema";
import type { TrpcContext } from "./_core/context";

const mocks = vi.hoisted(() => ({
  listStudents: vi.fn(),
  getStudentByUsername: vi.fn(),
  recordStudentLogin: vi.fn(),
  createManagedStudent: vi.fn(),
  updateManagedStudent: vi.fn(),
  resetManagedStudentPassword: vi.fn(),
  deleteManagedStudent: vi.fn(),
  verifyStudentPassword: vi.fn(),
  createStudentSessionToken: vi.fn(),
  programAdminConfigurationError: vi.fn(),
  validProgramAdminCredentials: vi.fn(),
  createProgramAdminToken: vi.fn(),
}));

vi.mock("./db", async importOriginal => {
  const actual = await importOriginal<typeof import("./db")>();
  return {
    ...actual,
    listStudents: mocks.listStudents,
    getStudentByUsername: mocks.getStudentByUsername,
    recordStudentLogin: mocks.recordStudentLogin,
  };
});

vi.mock("./studentService", async importOriginal => {
  const actual = await importOriginal<typeof import("./studentService")>();
  return {
    ...actual,
    createManagedStudent: mocks.createManagedStudent,
    updateManagedStudent: mocks.updateManagedStudent,
    resetManagedStudentPassword: mocks.resetManagedStudentPassword,
    deleteManagedStudent: mocks.deleteManagedStudent,
  };
});

vi.mock("./studentPassword", async importOriginal => {
  const actual = await importOriginal<typeof import("./studentPassword")>();
  return { ...actual, verifyStudentPassword: mocks.verifyStudentPassword };
});

vi.mock("./programAdminAuth", async importOriginal => {
  const actual = await importOriginal<typeof import("./programAdminAuth")>();
  return {
    ...actual,
    programAdminConfigurationError: mocks.programAdminConfigurationError,
    validProgramAdminCredentials: mocks.validProgramAdminCredentials,
    createProgramAdminToken: mocks.createProgramAdminToken,
  };
});

vi.mock("./studentAuth", async importOriginal => {
  const actual = await importOriginal<typeof import("./studentAuth")>();
  return { ...actual, createStudentSessionToken: mocks.createStudentSessionToken };
});

import { appRouter } from "./routers";
import { studentsRouter } from "./routers/students";
import { PROGRAM_ADMIN_COOKIE } from "./programAdminAuth";
import { STUDENT_COOKIE } from "./studentAuth";
import { StudentUsernameConflictError } from "./studentService";

const now = new Date("2026-01-01T00:00:00Z");
const profile: StudentIdentity = {
  id: 41,
  username: "qa.student",
  fullName: "QA Student",
  email: "qa.student@gmail.com",
  phoneNumber: "+12025550101",
  filiere: "SM",
  createdAt: now,
  updatedAt: now,
  lastSignedIn: now,
};
const studentRecord: Student = {
  ...profile,
  passwordHash: "scrypt$1$16384$8$1$test-salt$test-hash",
  sessionVersion: 0,
};
const validCreate = {
  username: "qa.student",
  password: "StrongPassword!123",
  fullName: "QA Student",
  email: "qa.student@gmail.com",
  phoneNumber: "+12025550101",
  filiere: "SM",
};

function contextFor(options: { user?: User | null; student?: StudentIdentity | null; cookie?: string } = {}) {
  const cookies: Array<{ name: string; value: string; options: Record<string, unknown> }> = [];
  const clearedCookies: Array<{ name: string; options: Record<string, unknown> }> = [];
  const context = {
    req: {
      protocol: "https",
      headers: {
        "x-forwarded-proto": "https",
        ...(options.cookie ? { cookie: options.cookie } : {}),
      },
    } as TrpcContext["req"],
    res: {
      cookie: (name: string, value: string, cookieOptions: Record<string, unknown>) => {
        cookies.push({ name, value, options: cookieOptions });
      },
      clearCookie: (name: string, cookieOptions: Record<string, unknown>) => {
        clearedCookies.push({ name, options: cookieOptions });
      },
    } as TrpcContext["res"],
    user: options.user ?? null,
    student: options.student ?? null,
  } satisfies TrpcContext;
  return { context, cookies, clearedCookies };
}

const adminUser = {
  id: 1,
  openId: "qa-admin",
  name: "Authenticated Admin",
  email: "admin@example.test",
  loginMethod: "program-admin",
  role: "admin",
  createdAt: now,
  updatedAt: now,
  lastSignedIn: now,
} as User;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.listStudents.mockResolvedValue([profile]);
  mocks.getStudentByUsername.mockResolvedValue(studentRecord);
  mocks.recordStudentLogin.mockResolvedValue(undefined);
  mocks.createManagedStudent.mockResolvedValue(profile);
  mocks.updateManagedStudent.mockResolvedValue(profile);
  mocks.resetManagedStudentPassword.mockResolvedValue(true);
  mocks.deleteManagedStudent.mockResolvedValue(true);
  mocks.verifyStudentPassword.mockResolvedValue(true);
  mocks.createStudentSessionToken.mockResolvedValue("qa-session-token");
  mocks.programAdminConfigurationError.mockReturnValue(null);
  mocks.validProgramAdminCredentials.mockReturnValue(true);
  mocks.createProgramAdminToken.mockResolvedValue("qa-admin-session-token");
});

describe("final student-management tRPC contract", () => {
  it("creates with required fullName, Gmail, phone, filiere, username and password, returning a sanitized profile", async () => {
    const caller = appRouter.createCaller(contextFor({ user: adminUser }).context);
    const result = await caller.students.create(validCreate as never);
    expect(result.student).toMatchObject({
      username: validCreate.username,
      fullName: validCreate.fullName,
      email: validCreate.email,
      phoneNumber: validCreate.phoneNumber,
      filiere: validCreate.filiere,
    });
    expect(Object.keys(result.student).some(key => /password|hash/i.test(key))).toBe(false);
    expect(mocks.createManagedStudent).toHaveBeenCalledWith(validCreate);
  });

  it("accepts a valid Gmail address case-insensitively and normalizes it before storage", async () => {
    const caller = appRouter.createCaller(contextFor({ user: adminUser }).context);
    const email = "Qa.Student+Study@GMAIL.COM";
    await caller.students.create({ ...validCreate, email } as never);
    expect(mocks.createManagedStudent).toHaveBeenCalledWith({ ...validCreate, email: email.toLowerCase() });
  });

  it("normalizes a Moroccan local phone number before storing the profile", async () => {
    const caller = appRouter.createCaller(contextFor({ user: adminUser }).context);
    const localInput = { ...validCreate, phoneNumber: "06 12 34 56 78" };
    await caller.students.create(localInput as never);
    expect(mocks.createManagedStudent).toHaveBeenCalledWith({
      ...localInput,
      phoneNumber: "+212612345678",
    });
  });

  it.each([
    ["username", { username: "", password: validCreate.password, fullName: validCreate.fullName, email: validCreate.email, phoneNumber: validCreate.phoneNumber, filiere: "SM" }],
    ["password", { ...validCreate, password: "short" }],
    ["fullName", { ...validCreate, fullName: "" }],
    ["email", { ...validCreate, email: "not-an-email" }],
    ["non-Gmail email", { ...validCreate, email: "student@outlook.com" }],
    ["phoneNumber", { ...validCreate, phoneNumber: "not-a-phone" }],
    ["filiere", { ...validCreate, filiere: "UNKNOWN" }],
  ])("rejects missing or malformed required %s input", async (_field, input) => {
    const caller = appRouter.createCaller(contextFor({ user: adminUser }).context);
    await expect(caller.students.create(input as never)).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(mocks.createManagedStudent).not.toHaveBeenCalled();
  });

  it("maps an existing username to a conflict response", async () => {
    mocks.createManagedStudent.mockRejectedValueOnce(new StudentUsernameConflictError());
    const caller = appRouter.createCaller(contextFor({ user: adminUser }).context);
    await expect(caller.students.create(validCreate as never)).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("validates username/password and returns useful invalid-input messages", async () => {
    const caller = appRouter.createCaller(contextFor({ user: adminUser }).context);
    const invalidUsername = { ...validCreate, username: "ab" };
    const usernameError = await caller.students.create(invalidUsername as never).catch(error => error as Error & { code?: string });
    expect(usernameError.code).toBe("BAD_REQUEST");
    expect(usernameError.message).toMatch(/username|3 characters/i);

    const invalidPassword = { ...validCreate, password: "short" };
    const passwordError = await caller.students.create(invalidPassword as never).catch(error => error as Error & { code?: string });
    expect(passwordError.code).toBe("BAD_REQUEST");
    expect(passwordError.message).toMatch(/password|12 characters/i);
  });

  it("updates fullName, email, phoneNumber, filiere and username in the returned profile", async () => {
    const caller = appRouter.createCaller(contextFor({ user: adminUser }).context);
    const update = {
      id: profile.id,
      username: "updated.student",
      fullName: "Updated Student",
      email: "updated.student@gmail.com",
      phoneNumber: "+12025550102",
      filiere: "PC",
    };
    const updatedProfile = { ...profile, ...update };
    mocks.updateManagedStudent.mockResolvedValueOnce(updatedProfile);
    const result = await caller.students.update(update as never);
    expect(result.student).toMatchObject(update);
    expect(Object.keys(result.student).some(key => /password|hash/i.test(key))).toBe(false);
  });

  it("rejects non-Gmail addresses when editing a student profile", async () => {
    const caller = appRouter.createCaller(contextFor({ user: adminUser }).context);
    await expect(caller.students.update({ id: profile.id, email: "student@outlook.com" } as never)).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(mocks.updateManagedStudent).not.toHaveBeenCalled();
  });

  it("normalizes email case on student profile edits", async () => {
    const caller = appRouter.createCaller(contextFor({ user: adminUser }).context);
    await caller.students.update({ id: profile.id, email: "QA.Student@GMAIL.COM" } as never);
    expect(mocks.updateManagedStudent).toHaveBeenCalledWith({ id: profile.id, email: "qa.student@gmail.com" });
  });

  it("applies name/username search and filiere filtering in the admin list procedure", async () => {
    const caller = appRouter.createCaller(contextFor({ user: adminUser }).context);
    const list = caller.students.list as unknown as (input: { search?: string; filiere?: "SM" | "PC" | "SVT" }) => Promise<unknown>;
    await list({ search: "QA Student", filiere: "SM" });
    expect(mocks.listStudents).toHaveBeenCalledWith({ search: "QA Student", filiere: "SM" });
  });

  it("returns full authenticated student identity and does not accept a client-owned ID", async () => {
    const caller = appRouter.createCaller(contextFor({ student: profile }).context);
    const result = await caller.students.me();
    expect(result).toMatchObject({
      id: profile.id,
      username: profile.username,
      fullName: profile.fullName,
      email: profile.email,
      phoneNumber: profile.phoneNumber,
      filiere: profile.filiere,
      role: "student",
    });
    expect(Object.keys(result).some(key => /password|hash/i.test(key))).toBe(false);
  });

  it("logs in with a separate HttpOnly student cookie and returns all required profile fields", async () => {
    const { context, cookies } = contextFor();
    const caller = appRouter.createCaller(context);
    const result = await caller.auth.studentLogin({ username: validCreate.username, password: validCreate.password });
    expect(result.student).toMatchObject({
      id: profile.id,
      username: profile.username,
      fullName: profile.fullName,
      email: profile.email,
      phoneNumber: profile.phoneNumber,
      filiere: profile.filiere,
      role: "student",
    });
    expect(Object.keys(result.student).some(key => /password|hash/i.test(key))).toBe(false);
    expect(cookies).toHaveLength(1);
    expect(cookies[0]?.name).toBe(STUDENT_COOKIE);
    expect(cookies[0]?.options).toMatchObject({ httpOnly: true, secure: true, sameSite: "none", path: "/" });
  });

  it("preserves admin and OAuth cookies when student login runs with mixed cookies", async () => {
    const cookieHeader = `${PROGRAM_ADMIN_COOKIE}=admin-session; ${COOKIE_NAME}=oauth-session; ${STUDENT_COOKIE}=old-student-session`;
    const { context, cookies, clearedCookies } = contextFor({ user: adminUser, student: profile, cookie: cookieHeader });

    await appRouter.createCaller(context).auth.studentLogin({ username: validCreate.username, password: validCreate.password });

    expect(context.req.headers.cookie).toBe(cookieHeader);
    expect(cookies).toHaveLength(1);
    expect(cookies[0]?.name).toBe(STUDENT_COOKIE);
    expect(clearedCookies).toEqual([]);
  });

  it("preserves the student cookie when administrator login runs with mixed cookies", async () => {
    const cookieHeader = `${STUDENT_COOKIE}=student-session`;
    const { context, cookies, clearedCookies } = contextFor({ student: profile, cookie: cookieHeader });

    await appRouter.createCaller(context).auth.adminLogin({ username: "qa-admin", password: validCreate.password });

    expect(context.req.headers.cookie).toBe(cookieHeader);
    expect(cookies).toHaveLength(1);
    expect(cookies[0]?.name).toBe(PROGRAM_ADMIN_COOKIE);
    expect(clearedCookies).toEqual([]);
  });

  it("uses a generic message for an unknown username or incorrect password", async () => {
    mocks.getStudentByUsername.mockResolvedValueOnce(undefined);
    const caller = appRouter.createCaller(contextFor().context);
    await expect(caller.auth.studentLogin({ username: "missing.student", password: validCreate.password })).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      message: "Incorrect username or password.",
    });
  });

  it("rejects a non-empty but incorrect password without issuing a student session", async () => {
    mocks.verifyStudentPassword.mockResolvedValueOnce(false);
    const { context, cookies } = contextFor();
    const caller = appRouter.createCaller(context);
    await expect(caller.auth.studentLogin({ username: validCreate.username, password: "wrong-but-non-empty" })).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      message: "Incorrect username or password.",
    });
    expect(cookies).toHaveLength(0);
    expect(mocks.createStudentSessionToken).not.toHaveBeenCalled();
    expect(mocks.recordStudentLogin).not.toHaveBeenCalled();
  });

  it("restricts every account-management route to admins while students can read only their own profile", async () => {
    const studentCaller = studentsRouter.createCaller(contextFor({ student: profile }).context);
    const operations: Array<() => Promise<unknown>> = [
      () => studentCaller.list({ search: "QA" }),
      () => studentCaller.create(validCreate as never),
      () => studentCaller.update({ id: profile.id, fullName: "Another Student" } as never),
      () => studentCaller.changePassword({ id: profile.id, password: "AnotherStrongPassword!123" }),
      () => studentCaller.delete({ id: profile.id }),
    ];
    for (const operation of operations) {
      await expect(operation()).rejects.toMatchObject({ code: "FORBIDDEN" });
    }
    await expect(studentCaller.me()).resolves.toMatchObject({ id: profile.id, username: profile.username });

    const anonymousCaller = studentsRouter.createCaller(contextFor().context);
    await expect(anonymousCaller.list({})).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(anonymousCaller.me()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("keeps admin and student identities scoped to their own routes when both sessions are present", async () => {
    const bothSessionsCaller = appRouter.createCaller(contextFor({ user: adminUser, student: profile }).context);
    await expect(bothSessionsCaller.auth.me()).resolves.toEqual(adminUser);
    const studentProfile = await bothSessionsCaller.students.me();
    expect(studentProfile).toMatchObject({
      id: profile.id,
      username: profile.username,
      fullName: profile.fullName,
      email: profile.email,
      filiere: profile.filiere,
      role: "student",
    });
    expect(studentProfile.id).not.toBe(adminUser.id);
    expect(Object.keys(studentProfile).some(key => /password|hash|openId/i.test(key))).toBe(false);

    const adminOnlyCaller = appRouter.createCaller(contextFor({ user: adminUser }).context);
    await expect(adminOnlyCaller.students.me()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("uses the dedicated student logout cookie without clearing OAuth or admin cookies", async () => {
    const { context, clearedCookies } = contextFor({ student: profile });
    await appRouter.createCaller(context).auth.studentLogout();
    expect(clearedCookies).toHaveLength(1);
    expect(clearedCookies[0]?.name).toBe(STUDENT_COOKIE);
    expect(clearedCookies[0]?.options).toMatchObject({ maxAge: -1, httpOnly: true, secure: true });
  });

  it("leaves the existing auth.me result unchanged for an administrator session", async () => {
    const result = await appRouter.createCaller(contextFor({ user: adminUser }).context).auth.me();
    expect(result).toEqual(adminUser);
  });

  it("clears only the administrator cookie on auth.adminLogout", async () => {
    const cookieHeader = `${PROGRAM_ADMIN_COOKIE}=admin-session; ${STUDENT_COOKIE}=student-session`;
    const { context, clearedCookies } = contextFor({ user: adminUser, student: profile, cookie: cookieHeader });

    const result = await appRouter.createCaller(context).auth.adminLogout();

    expect(result).toEqual({ success: true });
    expect(context.req.headers.cookie).toBe(cookieHeader);
    expect(clearedCookies).toHaveLength(1);
    expect(clearedCookies[0]?.name).toBe(PROGRAM_ADMIN_COOKIE);
    expect(clearedCookies[0]?.options).toMatchObject({ maxAge: -1, httpOnly: true, secure: true, sameSite: "none", path: "/" });
  });

  it("retains the legacy auth.logout cookie-clearing behavior", async () => {
    const { context, clearedCookies } = contextFor({ user: adminUser, student: profile });

    const result = await appRouter.createCaller(context).auth.logout();

    expect(result).toEqual({ success: true });
    expect(clearedCookies.map(cookie => cookie.name)).toEqual([COOKIE_NAME, PROGRAM_ADMIN_COOKIE]);
  });
});
