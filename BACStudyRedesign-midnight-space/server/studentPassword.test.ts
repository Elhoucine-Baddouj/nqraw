import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { hashStudentPassword, verifyStudentPassword } from "./studentPassword";

describe("student password hashing", () => {
  it("stores only a salted scrypt encoding and verifies the original password", async () => {
    const password = randomBytes(32).toString("base64url");
    const firstHash = await hashStudentPassword(password);

    expect(firstHash).toMatch(/^scrypt\$1\$16384\$8\$1\$/);
    expect(firstHash).not.toContain(password);
    await expect(verifyStudentPassword(password, firstHash)).resolves.toBe(true);
    await expect(verifyStudentPassword(randomBytes(32).toString("base64url"), firstHash)).resolves.toBe(false);
  });

  it("uses a fresh salt for each password hash and rejects malformed encodings", async () => {
    const password = randomBytes(32).toString("base64url");
    const firstHash = await hashStudentPassword(password);
    const secondHash = await hashStudentPassword(password);

    expect(secondHash).not.toBe(firstHash);
    await expect(verifyStudentPassword(password, "not-a-hash")).resolves.toBe(false);
  });
});
