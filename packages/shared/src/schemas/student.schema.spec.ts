import { describe, expect, it } from "vitest";
import { gmailSchema, studentCreateSchema, studentPasswordSchema, usernameSchema } from "./student.schema";

describe("usernameSchema", () => {
  it.each(["abc", "a.b-c_d", "user123", "a".repeat(32)])("accepts valid username %s", (value) => {
    expect(usernameSchema.safeParse(value).success).toBe(true);
  });

  it.each([
    "ab", // too short (< 3)
    "a".repeat(33), // too long (> 32)
    ".abc", // starts with punctuation
    "abc.", // ends with punctuation
    "ab c", // space not allowed
    "ab#c", // disallowed character
  ])("rejects invalid username %s", (value) => {
    expect(usernameSchema.safeParse(value).success).toBe(false);
  });
});

describe("gmailSchema", () => {
  it("accepts a @gmail.com address", () => {
    expect(gmailSchema.safeParse("student@gmail.com").success).toBe(true);
  });

  it.each(["student@yahoo.com", "student@gmail.co", "not-an-email"])("rejects %s", (value) => {
    expect(gmailSchema.safeParse(value).success).toBe(false);
  });
});

describe("studentPasswordSchema", () => {
  it("rejects a password under 12 characters", () => {
    expect(studentPasswordSchema.safeParse("short1234567").success).toBe(true); // exactly 12
    expect(studentPasswordSchema.safeParse("short12345").success).toBe(false); // 10
  });
});

describe("studentCreateSchema", () => {
  const base = {
    fullName: "Amine El Idrissi",
    phoneNumber: "+212600000000",
    gmail: "amine@gmail.com",
    username: "amine.elidrissi",
    filiere: "SM" as const,
    password: "a-strong-password-123",
  };

  it("accepts a fully valid payload", () => {
    expect(studentCreateSchema.safeParse(base).success).toBe(true);
  });

  it("rejects an unknown filiere", () => {
    expect(studentCreateSchema.safeParse({ ...base, filiere: "ES" }).success).toBe(false);
  });
});
