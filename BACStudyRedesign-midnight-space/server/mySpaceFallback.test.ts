import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { User } from "../drizzle/schema";
import type { TrpcContext } from "./_core/context";
import { readLocalMySpaceBook, saveLocalMySpaceBook } from "./localMySpaceStore";
import { mySpaceRouter } from "./routers/mySpace";

let dataDirectory = "";
let previousValues: Record<string, string | undefined> = {};

beforeEach(async () => {
  dataDirectory = await mkdtemp(path.join(os.tmpdir(), "my-space-rpc-"));
  previousValues = {
    MY_SPACE_LOCAL_DATA_DIR: process.env.MY_SPACE_LOCAL_DATA_DIR,
    DATABASE_URL: process.env.DATABASE_URL,
    NODE_ENV: process.env.NODE_ENV,
  };
  process.env.MY_SPACE_LOCAL_DATA_DIR = dataDirectory;
  process.env.DATABASE_URL = "";
  process.env.NODE_ENV = "development";
});

afterEach(async () => {
  for (const [key, value] of Object.entries(previousValues)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  await rm(dataDirectory, { recursive: true, force: true });
});

function callerFor(user: User | null) {
  const context = { req: {} as never, res: {} as never, user } as TrpcContext;
  return mySpaceRouter.createCaller(context);
}

describe("preview-local announcement publishing", () => {
  it("keeps the publish procedure admin-only and exposes successful posts in the student feed", async () => {
    const student = callerFor({ id: 2, role: "user" } as User);
    const admin = callerFor({ id: 1, role: "admin" } as User);
    const title = "Preview fallback test";

    await expect(
      student.publishAnnouncement({ title, body: "This must be rejected." }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await admin.publishAnnouncement({ title, body: "Students should see this." });
    const feed = await student.feed();
    expect(feed.announcements).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ title, body: "Students should see this." }),
      ]),
    );

    const content = await admin.adminContent();
    const published = content.announcements.find(item => item.title === title);
    expect(published).toBeDefined();
    await admin.deleteAnnouncement({ id: published!.id });
  });

  it("publishes a local PDF into the student library and removes it cleanly", async () => {
    const student = callerFor({ id: 2, role: "user" } as User);
    const admin = callerFor({ id: 1, role: "admin" } as User);
    const bytes = Buffer.from("%PDF-1.4\nstudent book");
    const stored = await saveLocalMySpaceBook(bytes);
    const fileName = stored.url.split("/").at(-1) || "";

    await admin.publishBook({
      title: "Preview book",
      description: "Visible to students",
      storageKey: stored.key,
      url: stored.url,
      mimeType: "application/pdf",
      size: bytes.length,
    });
    const feed = await student.feed();
    expect(feed.books).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ title: "Preview book", url: stored.url, size: bytes.length }),
      ]),
    );

    const content = await admin.adminContent();
    const published = content.books.find(item => item.title === "Preview book");
    expect(published).toBeDefined();
    await admin.deleteBook({ id: published!.id });
    expect(await readLocalMySpaceBook(fileName)).toBeNull();
  });

  it("does not use local persistence outside development", async () => {
    process.env.NODE_ENV = "production";
    const admin = callerFor({ id: 1, role: "admin" } as User);

    await expect(admin.publishAnnouncement({
      title: "Production fallback must stay disabled",
      body: "Database-backed publication remains required.",
    })).rejects.toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
    await expect(admin.adminContent()).resolves.toEqual({ announcements: [], books: [] });
  });
});
