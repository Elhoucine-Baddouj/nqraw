import type { Request } from "express";
import { describe, expect, it } from "vitest";
import { authenticateStudentRequest, createPreviewDemoStudentSession } from "./studentAuth";

function restoreEnv(name: string, value: string | undefined) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

describe("preview demo student sessions", () => {
  it("accepts a signed token only in the explicitly enabled development preview", async () => {
    const original = {
      nodeEnv: process.env.NODE_ENV,
      enabled: process.env.PREVIEW_DEMO_STUDENT_AUTH,
      databaseUrl: process.env.DATABASE_URL,
    };
    try {
      process.env.NODE_ENV = "development";
      process.env.PREVIEW_DEMO_STUDENT_AUTH = "true";
      process.env.DATABASE_URL = "";
      const session = await createPreviewDemoStudentSession("demo_student");
      const request = {
        protocol: "https",
        headers: { "x-preview-student-token": session.token },
      } as Request;
      await expect(authenticateStudentRequest(request)).resolves.toMatchObject({
        id: session.student.id,
        username: "demo_student",
      });

      process.env.NODE_ENV = "production";
      await expect(authenticateStudentRequest(request)).resolves.toBeNull();
    } finally {
      restoreEnv("NODE_ENV", original.nodeEnv);
      restoreEnv("PREVIEW_DEMO_STUDENT_AUTH", original.enabled);
      restoreEnv("DATABASE_URL", original.databaseUrl);
    }
  });

  it("does not issue preview sessions if a database is configured", async () => {
    const original = {
      nodeEnv: process.env.NODE_ENV,
      enabled: process.env.PREVIEW_DEMO_STUDENT_AUTH,
      databaseUrl: process.env.DATABASE_URL,
    };
    try {
      process.env.NODE_ENV = "development";
      process.env.PREVIEW_DEMO_STUDENT_AUTH = "true";
      process.env.DATABASE_URL = "mysql://configured";
      await expect(createPreviewDemoStudentSession("demo_student")).rejects.toThrow(/not enabled/i);
    } finally {
      restoreEnv("NODE_ENV", original.nodeEnv);
      restoreEnv("PREVIEW_DEMO_STUDENT_AUTH", original.enabled);
      restoreEnv("DATABASE_URL", original.databaseUrl);
    }
  });
});
