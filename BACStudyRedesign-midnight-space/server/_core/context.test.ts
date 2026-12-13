import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUserByOpenId: vi.fn(),
  isProgramAdminRequest: vi.fn(),
  authenticateStudentRequest: vi.fn(),
  authenticateRequest: vi.fn(),
}));

vi.mock("../db", () => ({ getUserByOpenId: mocks.getUserByOpenId }));
vi.mock("../programAdminAuth", () => ({ isProgramAdminRequest: mocks.isProgramAdminRequest }));
vi.mock("../studentAuth", () => ({ authenticateStudentRequest: mocks.authenticateStudentRequest }));
vi.mock("./env", () => ({ ENV: { ownerOpenId: "owner-profile-id" } }));
vi.mock("./sdk", () => ({ sdk: { authenticateRequest: mocks.authenticateRequest } }));

import { createContext } from "./context";

function contextOptions(cookie?: string) {
  return { req: { headers: cookie ? { cookie } : {} } as never, res: {} as never, info: {} as never };
}

const ownerProfile = {
  id: 45,
  openId: "owner-profile-id",
  name: "Stored Owner Name",
  email: "owner@example.test",
  loginMethod: "oauth",
  role: "user" as const,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
  lastSignedIn: new Date("2026-01-01T00:00:00Z"),
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.isProgramAdminRequest.mockResolvedValue(true);
  mocks.authenticateStudentRequest.mockResolvedValue(null);
});

describe("program-admin profile identity", () => {
  it("uses the persisted owner profile for the existing admin cookie session", async () => {
    mocks.getUserByOpenId.mockResolvedValue(ownerProfile);

    const context = await createContext(contextOptions());

    expect(mocks.getUserByOpenId).toHaveBeenCalledWith("owner-profile-id");
    expect(context.user).toMatchObject({
      id: 45,
      name: "Stored Owner Name",
      email: "owner@example.test",
      role: "admin",
      loginMethod: "program-admin",
    });
    expect(mocks.authenticateRequest).not.toHaveBeenCalled();
  });

  it("uses a neutral empty profile fallback rather than a hard-coded personal name", async () => {
    mocks.getUserByOpenId.mockResolvedValue(undefined);

    const context = await createContext(contextOptions());

    expect(context.user).toMatchObject({ id: 0, name: null, role: "admin" });
  });

  it("keeps the student identity independent when both admin and student sessions validate", async () => {
    const studentIdentity = {
      id: 91,
      username: "qa.student",
      fullName: "Student Profile",
      email: "student@example.test",
      phoneNumber: "+212612345678",
      filiere: "SM",
      createdAt: new Date("2026-01-01T00:00:00Z"),
      updatedAt: new Date("2026-01-01T00:00:00Z"),
      lastSignedIn: new Date("2026-01-01T00:00:00Z"),
    };
    mocks.getUserByOpenId.mockResolvedValue(ownerProfile);
    mocks.authenticateStudentRequest.mockResolvedValue(studentIdentity);

    const options = contextOptions("nqraw_program_admin=qa-admin-session; bac_student_session=qa-student-session");
    const context = await createContext(options);

    expect(context.user).toMatchObject({ id: ownerProfile.id, name: ownerProfile.name, role: "admin" });
    expect(context.student).toEqual(studentIdentity);
    expect(mocks.isProgramAdminRequest).toHaveBeenCalledWith(options.req);
    expect(mocks.authenticateStudentRequest).toHaveBeenCalledWith(options.req);
  });
});
