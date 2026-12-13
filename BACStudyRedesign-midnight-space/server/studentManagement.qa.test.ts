import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { StudentIdentity, User } from "../drizzle/schema";
import type { TrpcContext } from "./_core/context";
import { mySpaceRouter } from "./routers/mySpace";
import { programRouter } from "./routers/program";
import { studentsRouter } from "./routers/students";

const ownStudent: StudentIdentity = {
  id: 2401,
  username: "qa-student",
  fullName: "QA Student",
  email: "qa.student@example.test",
  phoneNumber: "+12025550101",
  filiere: "SM",
  createdAt: new Date("2026-01-01T00:00:00Z"),
  updatedAt: new Date("2026-01-01T00:00:00Z"),
  lastSignedIn: new Date("2026-01-01T00:00:00Z"),
};
const userStudent = { id: 2401, openId: "qa-student", role: "user" } as User;

function callerFor(user: User | null, student: StudentIdentity | null = null) {
  const context = { req: {} as never, res: {} as never, user, student } as TrpcContext;
  return {
    program: programRouter.createCaller(context),
    mySpace: mySpaceRouter.createCaller(context),
    students: studentsRouter.createCaller(context),
  };
}

describe("student-management QA coverage", () => {
  it("preserves the existing admin login/session flow separately from student auth", () => {
    const trpcRoutes = readFileSync(new URL("./routers.ts", import.meta.url), "utf8");
    const httpRoutes = readFileSync(new URL("./_core/index.ts", import.meta.url), "utf8");
    const context = readFileSync(new URL("./_core/context.ts", import.meta.url), "utf8");

    expect(trpcRoutes).toContain("adminLogin");
    expect(trpcRoutes).toContain("createProgramAdminToken");
    expect(httpRoutes).toContain('"/api/program-admin/login"');
    expect(context).toContain("isProgramAdminRequest");
    expect(context.indexOf("isProgramAdminRequest")).toBeLessThan(context.indexOf("sdk.authenticateRequest"));
  });

  it("requires server-backed student login/logout and a session-derived student greeting", () => {
    const home = readFileSync(new URL("../client/src/pages/Home.tsx", import.meta.url), "utf8");
    expect(home).toContain("trpc.auth.studentLogin.useMutation");
    expect(home).toContain("trpc.auth.studentLogout.useMutation");
    expect(home).not.toContain('localStorage.setItem("bac-authenticated", "true")');
    expect(home).toMatch(/home:\s*\(?\s*<HomeScreen\b[\s\S]*?studentName=/);
  });

  it("blocks the legacy localStorage bypass and gates student pages on a server profile", () => {
    const home = readFileSync(new URL("../client/src/pages/Home.tsx", import.meta.url), "utf8");
    const loginStart = home.indexOf("function LoginScreen");
    const homeStart = home.indexOf("export default function Home");
    const loginScreen = home.slice(loginStart, homeStart);

    expect(loginStart).toBeGreaterThanOrEqual(0);
    expect(home).not.toContain("bac-authenticated");
    expect(home).toContain("profileQuery.data ?? (previewDemoEnabled ? previewDemoSession : null)");
    expect(home).toContain("if (previewDemoEnabled && password.length > 0)");
    expect(home).toContain("PREVIEW_DEMO_SESSION_KEY");
    expect(home).toContain("if (!import.meta.env.DEV) return;");
    expect(home).toMatch(/if\s*\(!profile\)\s*return\s*\(?\s*<LoginScreen/);
    expect(home).toContain("studentLogin.mutate({ username, password })");
    expect(loginScreen).toContain("onLogin(username.trim(), password)");
    expect(loginScreen).not.toContain("localStorage");
    expect(home).not.toContain("setAuthenticated");
  });

  it("requires explicit sign-out before either role dashboard when the other role session is active", () => {
    const home = readFileSync(new URL("../client/src/pages/Home.tsx", import.meta.url), "utf8");
    const admin = readFileSync(new URL("../client/src/pages/AdminProgram.tsx", import.meta.url), "utf8");
    expect(home).toMatch(/if\s*\(\s*adminSessionQuery\.data\?\.role === "admin"\s*\)[\s\S]*?<AccountSwitchGate/);
    expect(home).toContain("switchFromAdmin.mutate()");
    const adminGateCondition = admin.match(/if\s*\(([^)]*studentSession\.data[^)]*)\)\s*\{\s*return <AccountSwitchGate/s)?.[1] ?? "";
    expect(adminGateCondition).toBeTruthy();
    expect(adminGateCondition).not.toMatch(/!isAuthenticated/);
    expect(admin).toContain("studentLogout.mutate()");
  });

  it("namespaces student workspace data by authenticated student ID to prevent cross-account bleed", () => {
    const home = readFileSync(new URL("../client/src/pages/Home.tsx", import.meta.url), "utf8");
    expect(home).toMatch(/const studentStorageKey\s*=\s*\(studentId:\s*number,\s*key:\s*string\)\s*=>\s*`bac-student:\$\{studentId\}:\$\{key\}`/);
    expect(home).toContain("if (!studentId || workspaceLoadedFor !== studentId) return");
    for (const key of [
      "tasks",
      "plans",
      "deadlines",
      "note",
      "study-notes",
      "canvas-snapshots",
      "recent-pdfs",
      "favorite-pdfs",
      "focus-selected",
      "focus-seconds",
      "focus-running",
      "focus-end-at",
    ]) {
      expect(home).toContain(`studentStorageKey(studentId, "${key}")`);
    }
    expect(home).not.toContain('localStorage.setItem("bac-tasks"');
  });

  it("uses the server-provided account name in admin chrome rather than a hard-coded personal greeting", () => {
    const admin = readFileSync(new URL("../client/src/pages/AdminProgram.tsx", import.meta.url), "utf8");
    expect(admin).toContain('user.name || user.email || t("Platform owner")');
    expect(admin).not.toContain("OUBBA Mouad");
  });

  it.each([
    ["program status", async () => callerFor(userStudent).program.status()],
    ["program upload preparation", async () => callerFor(userStudent).program.prepareUpload({ fileName: "qa.zip" })],
    [
      "program upload",
      async () => callerFor(userStudent).program.upload({ category: "SM", fileName: "qa.zip", archiveKey: "qa/qa.zip" }),
    ],
  ])("blocks a student role from the existing %s procedure", async (_name, invoke) => {
    await expect(invoke()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it.each([
    ["content listing", async () => callerFor(userStudent).mySpace.adminContent()],
    ["announcement publishing", async () => callerFor(userStudent).mySpace.publishAnnouncement({ title: "QA", body: "QA" })],
    ["book publishing", async () => callerFor(userStudent).mySpace.publishBook({ title: "QA", storageKey: "qa.pdf", url: "/qa.pdf", mimeType: "application/pdf", size: 1 })],
    ["announcement editing", async () => callerFor(userStudent).mySpace.updateAnnouncement({ id: 1, title: "QA", body: "QA" })],
    ["announcement deletion", async () => callerFor(userStudent).mySpace.deleteAnnouncement({ id: 1 })],
    ["book editing", async () => callerFor(userStudent).mySpace.updateBook({ id: 1, title: "QA", description: "QA" })],
    ["book deletion", async () => callerFor(userStudent).mySpace.deleteBook({ id: 1 })],
  ])("blocks a student role from existing My Space %s", async (_name, invoke) => {
    await expect(invoke()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("requires a server-derived student identity for the student-only profile procedure", async () => {
    await expect(callerFor(null).students.me()).rejects.toMatchObject({ code: "FORBIDDEN" });
    const profile = await callerFor(null, ownStudent).students.me();
    expect(profile.id).toBe(ownStudent.id);
    expect(profile.username).toBe(ownStudent.username);
    expect(profile.fullName).toBe(ownStudent.fullName);
    expect(profile.email).toBe(ownStudent.email);
    expect(profile.phoneNumber).toBe(ownStudent.phoneNumber);
    expect(profile.filiere).toBe(ownStudent.filiere);
    expect((profile as Record<string, unknown>).passwordHash).toBeUndefined();
  });

  it("checks responsive rules exist for the real admin-student page at tablet and phone widths", () => {
    const page = readFileSync(new URL("../client/src/pages/AdminStudents.tsx", import.meta.url), "utf8");
    const css = readFileSync(new URL("../client/src/pages/admin-students.css", import.meta.url), "utf8");
    expect(page).toContain("admin-student-search");
    expect(page).toContain("admin-student-filter");
    expect(page).toContain('type="tel" autoComplete="tel" required');
    expect(page).toContain('type="email" autoComplete="email" required pattern=');
    expect(page).toContain('required minLength={3} maxLength={32}');
    expect(page).toContain('required minLength={12} maxLength={128}');
    expect(css).toContain("@media (max-width: 760px)");
    expect(css).toContain("@media (max-width: 520px)");
    expect(css).toContain(".admin-student-row");
    expect(css).toContain(".admin-student-dialog-form .admin-student-fields-grid");
  });
});
