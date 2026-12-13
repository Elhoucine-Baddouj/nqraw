import { beforeEach, describe, expect, it, vi } from "vitest";
import type { StudentIdentity } from "../drizzle/schema";

const dbMocks = vi.hoisted(() => ({
  createStudentAccount: vi.fn(),
  changeStudentPassword: vi.fn(),
}));

vi.mock("./db", async importOriginal => {
  const actual = await importOriginal<typeof import("./db")>();
  return {
    ...actual,
    createStudentAccount: dbMocks.createStudentAccount,
    changeStudentPassword: dbMocks.changeStudentPassword,
  };
});

import { createManagedStudent, resetManagedStudentPassword } from "./studentService";
import { verifyStudentPassword } from "./studentPassword";

const now = new Date("2026-01-01T00:00:00Z");
const profile: StudentIdentity = {
  id: 41,
  username: "qa.student",
  fullName: "QA Student",
  email: "qa.student@example.test",
  phoneNumber: "+12025550101",
  filiere: "SM",
  createdAt: now,
  updatedAt: now,
  lastSignedIn: now,
};

beforeEach(() => {
  vi.clearAllMocks();
  dbMocks.createStudentAccount.mockResolvedValue(profile);
  dbMocks.changeStudentPassword.mockResolvedValue(true);
});

describe("student credential persistence QA", () => {
  it("persists a salted scrypt hash instead of the cleartext password and returns only a safe profile", async () => {
    const cleartext = "Strong password for QA 123!";
    const result = await createManagedStudent({
      username: profile.username,
      fullName: profile.fullName,
      email: profile.email,
      phoneNumber: profile.phoneNumber,
      filiere: profile.filiere,
      password: cleartext,
    });

    expect(dbMocks.createStudentAccount).toHaveBeenCalledTimes(1);
    const stored = dbMocks.createStudentAccount.mock.calls[0]?.[0] as { passwordHash: string; username: string };
    expect(stored.username).toBe(profile.username);
    expect(stored.passwordHash).toMatch(/^scrypt\$1\$16384\$8\$1\$/);
    expect(stored.passwordHash).not.toContain(cleartext);
    await expect(verifyStudentPassword(cleartext, stored.passwordHash)).resolves.toBe(true);
    expect(result).toEqual(profile);
    expect("passwordHash" in result).toBe(false);
  });

  it("hashes an administrator-set new password before the storage update", async () => {
    const cleartext = "Another strong password 456!";
    await expect(resetManagedStudentPassword(profile.id, cleartext)).resolves.toBe(true);

    expect(dbMocks.changeStudentPassword).toHaveBeenCalledTimes(1);
    const [studentId, passwordHash] = dbMocks.changeStudentPassword.mock.calls[0] as [number, string];
    expect(studentId).toBe(profile.id);
    expect(passwordHash).toMatch(/^scrypt\$1\$16384\$8\$1\$/);
    expect(passwordHash).not.toContain(cleartext);
    await expect(verifyStudentPassword(cleartext, passwordHash)).resolves.toBe(true);
  });
});
