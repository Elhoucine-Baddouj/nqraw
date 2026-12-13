import { describe, expect, it } from "vitest";
import { previewDemoStudentAuthEnabled } from "./previewDemoAuth";

describe("temporary preview demo student auth", () => {
  it("enables only with an explicit development flag and no database", () => {
    expect(previewDemoStudentAuthEnabled({
      NODE_ENV: "development",
      PREVIEW_DEMO_STUDENT_AUTH: "true",
      DATABASE_URL: "",
    })).toBe(true);
  });

  it.each([
    ["production", { NODE_ENV: "production", PREVIEW_DEMO_STUDENT_AUTH: "true", DATABASE_URL: "" }],
    ["database configured", { NODE_ENV: "development", PREVIEW_DEMO_STUDENT_AUTH: "true", DATABASE_URL: "mysql://configured" }],
    ["flag missing", { NODE_ENV: "development", PREVIEW_DEMO_STUDENT_AUTH: "", DATABASE_URL: "" }],
    ["flag is not exact true", { NODE_ENV: "development", PREVIEW_DEMO_STUDENT_AUTH: "1", DATABASE_URL: "" }],
  ])("stays disabled when %s", (_name, env) => {
    expect(previewDemoStudentAuthEnabled(env)).toBe(false);
  });
});
