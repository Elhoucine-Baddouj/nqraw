import express from "express";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { StudentIdentity, User } from "../drizzle/schema";
import { protectApiMutations } from "./_core/csrf";
import type { TrpcContext } from "./_core/context";
import {
  readLocalMySpaceBook,
  readLocalMySpaceImage,
  saveLocalMySpaceBook,
} from "./localMySpaceStore";
import { registerMySpaceMediaRoutes } from "./mySpaceMediaRoutes";
import { mySpaceRouter } from "./routers/mySpace";

let dataDirectory = "";
let server: Server | null = null;
let baseUrl = "";
let currentUser: User | null = null;
let currentStudent: StudentIdentity | null = null;
let previousEnvironment: Record<string, string | undefined> = {};
let objectStorageKeys: string[] = [];

const adminUser = { id: 1, role: "admin", openId: "admin" } as User;
const studentIdentity = {
  id: 42,
  username: "reader.student",
  fullName: "Reader Student",
  email: "reader.student@gmail.com",
  phoneNumber: "+212600000000",
  filiere: "SM",
} as StudentIdentity;

beforeEach(async () => {
  dataDirectory = await mkdtemp(path.join(os.tmpdir(), "my-space-media-routes-"));
  previousEnvironment = {
    MY_SPACE_LOCAL_DATA_DIR: process.env.MY_SPACE_LOCAL_DATA_DIR,
    DATABASE_URL: process.env.DATABASE_URL,
    NODE_ENV: process.env.NODE_ENV,
  };
  process.env.MY_SPACE_LOCAL_DATA_DIR = dataDirectory;
  process.env.DATABASE_URL = "";
  process.env.NODE_ENV = "development";
  currentUser = null;
  currentStudent = null;
  objectStorageKeys = [];
});

afterEach(async () => {
  if (server) {
    await new Promise<void>((resolve, reject) => {
      server!.close(error => error ? reject(error) : resolve());
    });
    server = null;
  }
  for (const [key, value] of Object.entries(previousEnvironment)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  await rm(dataDirectory, { recursive: true, force: true });
});

function callerFor(user: User | null, student: StudentIdentity | null) {
  const context = { req: {} as never, res: {} as never, user, student } as TrpcContext;
  return mySpaceRouter.createCaller(context);
}

async function startRouteServer(): Promise<string> {
  const app = express();
  app.use("/api", protectApiMutations);
  registerMySpaceMediaRoutes(app, {
    createContext: async ({ req, res }) => ({ req, res, user: currentUser, student: currentStudent }),
    getDb: async () => null,
    storagePut: async key => {
      objectStorageKeys.push(key);
      return { key, url: `/manus-storage/${key}` };
    },
  });

  server = createServer(app);
  await new Promise<void>((resolve, reject) => {
    server!.once("error", reject);
    server!.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
  return baseUrl;
}

function apiOriginHeaders(contentType: string) {
  return { "Content-Type": contentType, Origin: baseUrl };
}

describe("My Space local media upload and serving routes", () => {
  it("uploads PDF bytes locally without object storage, publishes metadata, and lets a student open the PDF", async () => {
    currentUser = adminUser;
    const origin = await startRouteServer();
    const pdfBytes = Buffer.from("%PDF-1.4\nstudent course book");

    const uploadResponse = await fetch(`${origin}/api/my-space/upload-book?fileName=course.pdf`, {
      method: "POST",
      headers: apiOriginHeaders("application/pdf"),
      body: new Uint8Array(pdfBytes),
    });
    expect(uploadResponse.status).toBe(200);
    const uploaded = await uploadResponse.json() as {
      key: string; url: string; fileName: string; size: number; mimeType: string;
    };
    expect(uploaded.key).toMatch(/^local\/my-space\/books\/[0-9a-f-]+\.pdf$/i);
    expect(uploaded.url).toMatch(/^\/my-space-local-books\/[0-9a-f-]+\.pdf$/i);
    expect(uploaded.size).toBe(pdfBytes.length);
    expect(uploaded.mimeType).toBe("application/pdf");
    expect(objectStorageKeys).toEqual([]);
    const fileName = uploaded.url.split("/").at(-1)!;
    expect(await readLocalMySpaceBook(fileName)).toEqual(pdfBytes);

    await callerFor(adminUser, null).publishBook({
      title: "Published local PDF",
      description: "Admin upload persisted to local storage",
      storageKey: uploaded.key,
      url: uploaded.url,
      mimeType: uploaded.mimeType,
      size: uploaded.size,
    });
    const feed = await callerFor(null, studentIdentity).feed();
    expect(feed.books).toEqual(expect.arrayContaining([
      expect.objectContaining({ title: "Published local PDF", url: uploaded.url }),
    ]));

    currentUser = null;
    currentStudent = studentIdentity;
    const opened = await fetch(`${origin}${uploaded.url}`);
    expect(opened.status).toBe(200);
    expect(opened.headers.get("content-type")).toContain("application/pdf");
    expect(opened.headers.get("cache-control")).toBe("private, no-store");
    expect(opened.headers.get("x-content-type-options")).toBe("nosniff");
    expect(Buffer.from(await opened.arrayBuffer())).toEqual(pdfBytes);
  });

  it("lets an authenticated student view an admin-uploaded local image for an announcement", async () => {
    currentUser = adminUser;
    const origin = await startRouteServer();
    const imageBytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]);
    const uploadResponse = await fetch(`${origin}/api/my-space/upload-image?fileName=notice.png&mimeType=image%2Fpng`, {
      method: "POST",
      headers: apiOriginHeaders("image/png"),
      body: new Uint8Array(imageBytes),
    });
    expect(uploadResponse.status).toBe(200);
    const uploaded = await uploadResponse.json() as { key: string; url: string };
    expect(uploaded.url).toMatch(/^\/my-space-local-images\/[0-9a-f-]+\.png$/i);
    expect(objectStorageKeys).toEqual([]);
    const fileName = uploaded.url.split("/").at(-1)!;
    expect(await readLocalMySpaceImage(fileName)).toEqual({ data: imageBytes, mimeType: "image/png" });

    await callerFor(adminUser, null).publishAnnouncement({
      title: "Notice with local image",
      body: "Visible in the student session.",
      imageUrl: uploaded.url,
    });
    const feed = await callerFor(null, studentIdentity).feed();
    expect(feed.announcements).toEqual(expect.arrayContaining([
      expect.objectContaining({ title: "Notice with local image", imageUrl: uploaded.url }),
    ]));

    currentUser = null;
    currentStudent = studentIdentity;
    const opened = await fetch(`${origin}${uploaded.url}`);
    expect(opened.status).toBe(200);
    expect(opened.headers.get("content-type")).toContain("image/png");
    expect(Buffer.from(await opened.arrayBuffer())).toEqual(imageBytes);
  });

  it("rejects anonymous and non-admin-user access, and rejects traversal-style filenames", async () => {
    const stored = await saveLocalMySpaceBook(Buffer.from("%PDF-1.4\nprivate"));
    const origin = await startRouteServer();

    const anonymousResponse = await fetch(`${origin}${stored.url}`);
    expect(anonymousResponse.status).toBe(401);

    currentUser = { id: 7, role: "user" } as User;
    const ordinaryUserResponse = await fetch(`${origin}${stored.url}`);
    expect(ordinaryUserResponse.status).toBe(403);

    currentUser = null;
    currentStudent = studentIdentity;
    const traversalResponse = await fetch(`${origin}/my-space-local-books/%2e%2e%2f..%2fannouncements.json`);
    expect(traversalResponse.status).not.toBe(200);
  });

  it("keeps upload admin-only and preserves object-storage uploads outside the local fallback", async () => {
    const origin = await startRouteServer();
    currentStudent = studentIdentity;
    const denied = await fetch(`${origin}/api/my-space/upload-book?fileName=course.pdf`, {
      method: "POST",
      headers: apiOriginHeaders("application/pdf"),
      body: new Uint8Array(Buffer.from("%PDF-1.4\n")),
    });
    expect(denied.status).toBe(403);
    expect(objectStorageKeys).toEqual([]);

    process.env.NODE_ENV = "production";
    currentStudent = null;
    currentUser = adminUser;
    const productionUpload = await fetch(`${origin}/api/my-space/upload-book?fileName=course.pdf`, {
      method: "POST",
      headers: apiOriginHeaders("application/pdf"),
      body: new Uint8Array(Buffer.from("%PDF-1.4\nproduction object storage")),
    });
    expect(productionUpload.status).toBe(200);
    const stored = await productionUpload.json() as { key: string; url: string };
    expect(stored.url).toMatch(/^\/manus-storage\//);
    expect(objectStorageKeys).toHaveLength(1);
    expect(objectStorageKeys[0]).toMatch(/^my-space\/books\/1\/course\.pdf$/);
  });
});
