import express, { type Express, type Response } from "express";
import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { MAX_MY_SPACE_BOOK_BYTES, MAX_MY_SPACE_IMAGE_BYTES } from "../shared/mySpace";
import { createContext, type TrpcContext } from "./_core/context";
import { previewDemoStudentAuthEnabled } from "./previewDemoAuth";
import {
  createPreviewDemoStudentSession,
  STUDENT_COOKIE,
  studentCookieOptions,
} from "./studentAuth";
import {
  createStudentSpaceFolder,
  getStudentSpaceFile,
  getStudentSpaceFolder,
  listStudentSpaceContents,
  readStudentSpaceFile,
  storeStudentSpaceFile,
} from "./studentSpaceStore";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MIME_TO_EXTENSION: Record<string, string> = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/heic": "heic",
  "image/avif": "avif",
  "image/bmp": "bmp",
};
type ContextFactory = (opts: CreateExpressContextOptions) => Promise<TrpcContext>;

export type StudentSpaceRouteDependencies = {
  createContext?: ContextFactory;
};

function unauthorized(res: Response): void {
  res.status(401).json({ error: "Sign in as a student to use My Space." });
}

export function detectAllowedMime(data: Buffer): string | null {
  if (data.length >= 5 && data.subarray(0, 1024).includes(Buffer.from("%PDF-"))) {
    return "application/pdf";
  }
  if (data.length >= 8 && data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return "image/png";
  }
  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) {
    return "image/jpeg";
  }
  if (data.length >= 12 && data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }
  if (data.length >= 12 && data.toString("ascii", 4, 8) === "ftyp") {
    const brand = data.toString("ascii", 8, 12);
    if (brand === "avif" || brand === "avis") return "image/avif";
    if (["heic", "heix", "hevc", "hevx", "mif1", "msf1"].includes(brand)) return "image/heic";
  }
  if (data.length >= 2 && data[0] === 0x42 && data[1] === 0x4d) return "image/bmp";
  if (data.length >= 6 && (data.toString("ascii", 0, 6) === "GIF87a" || data.toString("ascii", 0, 6) === "GIF89a")) {
    return "image/gif";
  }
  return null;
}

function cleanFileName(value: unknown): string {
  if (typeof value !== "string") return "";
  const name = value.replace(/[\\/]/g, " ").replace(/[\u0000-\u001f\u007f]/g, "").trim();
  return name.slice(0, 180);
}

function setPrivateFileHeaders(res: Response, name: string, download: boolean): void {
  const disposition = download ? "attachment" : "inline";
  const safeName = name.replace(/["\\\r\n]/g, "_");
  res.set({
    "Cache-Control": "private, no-store",
    "Content-Disposition": `${disposition}; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(name)}`,
    "Cross-Origin-Resource-Policy": "same-origin",
    "X-Content-Type-Options": "nosniff",
  });
}

function apiError(res: Response, error: unknown, fallback: string): void {
  const message = error instanceof Error ? error.message : fallback;
  const expectedError = /^(Folder names|The parent folder|The destination folder|A folder with that name|Folders can be nested|A student can|This upload would exceed|Only PDF)/i.test(message);
  const status = /not found/i.test(message) ? 404 : expectedError ? 400 : 500;
  res.status(status).json({ error: status === 500 ? fallback : message || fallback });
}

async function breadcrumbsFor(studentId: number, folderId: string | null) {
  const chain: Array<{ id: string; name: string }> = [];
  let cursor = folderId;
  const seen = new Set<string>();
  while (cursor && !seen.has(cursor) && chain.length < 32) {
    seen.add(cursor);
    const folder = await getStudentSpaceFolder(studentId, cursor);
    if (!folder) break;
    chain.push({ id: folder.id, name: folder.name });
    cursor = folder.parentId;
  }
  return chain.reverse();
}

export function registerStudentSpaceRoutes(
  app: Express,
  dependencies: StudentSpaceRouteDependencies = {},
): void {
  const makeContext = dependencies.createContext ?? createContext;

  app.post("/api/preview/student-login", async (req, res) => {
    if (!previewDemoStudentAuthEnabled()) {
      res.status(404).json({ error: "Preview demo sign-in is not enabled." });
      return;
    }
    const username = typeof req.body?.username === "string" ? req.body.username.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!/^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?$/.test(username) || username.length < 3 || username.length > 32 || !password.trim()) {
      res.status(400).json({ error: "Enter a valid username and a non-empty password." });
      return;
    }
    try {
      const session = await createPreviewDemoStudentSession(username);
      res.cookie(STUDENT_COOKIE, session.token, studentCookieOptions(req));
      res.setHeader("Cache-Control", "no-store");
      res.json({ student: session.student, token: session.token });
    } catch (error) {
      res.status(503).json({ error: error instanceof Error ? error.message : "Preview sign-in is unavailable." });
    }
  });

  app.get("/api/student-space/contents", async (req, res) => {
    try {
      const ctx = await makeContext({ req, res, info: {} as any });
      if (!ctx.student) return unauthorized(res);
      const rawFolderId = typeof req.query.folderId === "string" ? req.query.folderId : "";
      const folderId = rawFolderId || null;
      if (folderId && !UUID.test(folderId)) {
        res.status(400).json({ error: "The folder identifier is invalid." });
        return;
      }
      if (folderId && !(await getStudentSpaceFolder(ctx.student.id, folderId))) {
        res.status(404).json({ error: "Folder not found." });
        return;
      }
      const contents = await listStudentSpaceContents(ctx.student.id, folderId);
      res.setHeader("Cache-Control", "private, no-store");
      res.json({ ...contents, breadcrumbs: await breadcrumbsFor(ctx.student.id, folderId) });
    } catch (error) {
      apiError(res, error, "Could not load My Space.");
    }
  });

  app.post("/api/student-space/folders", async (req, res) => {
    try {
      const ctx = await makeContext({ req, res, info: {} as any });
      if (!ctx.student) return unauthorized(res);
      const name = typeof req.body?.name === "string" ? req.body.name : "";
      const parentId = req.body?.parentId === null || req.body?.parentId === undefined || req.body?.parentId === ""
        ? null
        : typeof req.body.parentId === "string" && UUID.test(req.body.parentId)
          ? req.body.parentId
          : undefined;
      if (parentId === undefined) {
        res.status(400).json({ error: "The parent folder identifier is invalid." });
        return;
      }
      const folder = await createStudentSpaceFolder(ctx.student.id, name, parentId);
      res.setHeader("Cache-Control", "private, no-store");
      res.status(201).json({ folder });
    } catch (error) {
      apiError(res, error, "The folder could not be created.");
    }
  });

  app.post(
    "/api/student-space/files",
    express.raw({ type: "*/*", limit: `${MAX_MY_SPACE_BOOK_BYTES / 1024 / 1024 + 1}mb` }),
    async (req, res) => {
      try {
        const ctx = await makeContext({ req, res, info: {} as any });
        if (!ctx.student) return unauthorized(res);
        const name = cleanFileName(req.query.fileName);
        const rawFolderId = typeof req.query.folderId === "string" ? req.query.folderId : "";
        const folderId = rawFolderId || null;
        if (!name) {
          res.status(400).json({ error: "Choose a file with a valid name." });
          return;
        }
        if (folderId && (!UUID.test(folderId) || !(await getStudentSpaceFolder(ctx.student.id, folderId)))) {
          res.status(404).json({ error: "The destination folder was not found." });
          return;
        }
        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
          res.status(400).json({ error: "The selected file is empty." });
          return;
        }
        const mimeType = detectAllowedMime(req.body);
        if (!mimeType) {
          res.status(415).json({ error: "Upload a PDF or a supported image file." });
          return;
        }
        const limit = mimeType === "application/pdf" ? MAX_MY_SPACE_BOOK_BYTES : MAX_MY_SPACE_IMAGE_BYTES;
        if (req.body.length > limit) {
          const limitMb = Math.floor(limit / 1024 / 1024);
          res.status(413).json({ error: `This file exceeds the ${limitMb} MB limit.` });
          return;
        }
        const extension = MIME_TO_EXTENSION[mimeType];
        const cleanedName = name.replace(/\.[^.]+$/, "").trim().slice(0, 160) || "Upload";
        const file = await storeStudentSpaceFile({
          studentId: ctx.student.id,
          folderId,
          name: `${cleanedName}.${extension}`,
          mimeType,
          data: req.body,
        });
        res.setHeader("Cache-Control", "private, no-store");
        res.status(201).json({ file });
      } catch (error) {
        apiError(res, error, "The file could not be uploaded.");
      }
    },
  );

  app.get("/api/student-space/files/:fileId", async (req, res) => {
    try {
      const ctx = await makeContext({ req, res, info: {} as any });
      if (!ctx.student) return unauthorized(res);
      const fileId = req.params.fileId;
      if (!UUID.test(fileId)) {
        res.status(404).end();
        return;
      }
      const file = await getStudentSpaceFile(ctx.student.id, fileId);
      if (!file) {
        res.status(404).end();
        return;
      }
      const stored = await readStudentSpaceFile(ctx.student.id, fileId);
      if (!stored) {
        res.status(404).end();
        return;
      }
      setPrivateFileHeaders(res, stored.file.name, req.query.download === "1");
      res.type(stored.file.mimeType).setHeader("Content-Length", String(stored.data.length)).send(stored.data);
    } catch {
      res.status(500).json({ error: "The file could not be opened." });
    }
  });
}
