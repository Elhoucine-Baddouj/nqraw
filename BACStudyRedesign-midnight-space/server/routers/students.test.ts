import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { User, StudentIdentity } from "../../drizzle/schema";
import type { TrpcContext } from "../_core/context";
import { studentsRouter } from "./students";

function studentIdentity(overrides: Partial<StudentIdentity> = {}): StudentIdentity {
  return {
    id: 10,
    username: "student10",
    fullName: "Student Ten",
    email: "student10@example.ma",
    phoneNumber: "+212612345678",
    filiere: "SM",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    lastSignedIn: new Date("2026-01-01T00:00:00Z"),
    ...overrides,
  };
}

function callerFor(user: User | null, student: StudentIdentity | null) {
  const context = { req: {} as never, res: {} as never, user, student } as TrpcContext;
  return studentsRouter.createCaller(context);
}

const strongPassword = () => randomBytes(24).toString("base64url");
const admin = { id: 1, openId: "admin", role: "admin" } as User;

describe("student profile routes", () => {
  it("returns only the identity from the active student session", async () => {
    const first = callerFor(null, studentIdentity({ id: 10, username: "student10" }));
    const second = callerFor(null, studentIdentity({ id: 11, username: "student11", fullName: "Student Eleven" }));

    const firstProfile = await first.me();
    const secondProfile = await second.me();
    expect(firstProfile).toMatchObject({
      id: 10,
      username: "student10",
      fullName: "Student Ten",
      email: "student10@example.ma",
      phoneNumber: "+212612345678",
      filiere: "SM",
    });
    expect(secondProfile).toMatchObject({ id: 11, username: "student11", fullName: "Student Eleven" });
    expect(firstProfile).not.toHaveProperty("passwordHash");
    expect(secondProfile).not.toHaveProperty("passwordHash");
  });

  it("rejects unauthenticated and administrator callers from the student-only profile route", async () => {
    await expect(callerFor(null, null).me()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(callerFor(admin, null).me()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("rejects a student from every admin-only management route", async () => {
    const caller = callerFor(null, studentIdentity());
    const newStudent = {
      username: "another1",
      password: strongPassword(),
      fullName: "Another Student",
      email: "another@example.ma",
      phoneNumber: "+212612345679",
      filiere: "PC" as const,
    };

    await expect(caller.list({})).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.create(newStudent)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.update({ id: 11, fullName: "Attempted change" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.changePassword({ id: 11, password: strongPassword() })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.delete({ id: 11 })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("validates email, phone, filière, username, and password before any database write", async () => {
    const caller = callerFor(admin, null);
    const invalidStudent = {
      username: "bad username",
      password: "short",
      fullName: "",
      email: "not-an-email",
      phoneNumber: "123",
      filiere: "unknown",
    };
    await expect(caller.create(invalidStudent as never)).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(caller.list({ filiere: "unknown" as never })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
