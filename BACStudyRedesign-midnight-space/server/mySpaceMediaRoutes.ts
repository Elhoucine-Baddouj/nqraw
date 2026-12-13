import express, { type Express, type Response } from "express";
import path from "node:path";
import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { MAX_MY_SPACE_BOOK_BYTES, MAX_MY_SPACE_IMAGE_BYTES } from "../shared/mySpace";
import { createContext, type TrpcContext } from "./_core/context";
import { getDb } from "./db";
import { isAdministrator } from "./programAdminAuth";
import {
  localMySpaceFallbackEnabled,
  readLocalMySpaceBook,
  readLocalMySpaceImage,
  saveLocalMySpaceBook,
  saveLocalMySpaceImage,
} from "./localMySpaceStore";
import { storagePut } from "./storage";

const SAFE_LOCAL_BOOK_FILE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/i;
const SAFE_LOCAL_IMAGE_FILE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:png|jpe?g|webp|gif)$/i;
const SAFE_IMAGE_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

type MediaContextFactory = (opts: CreateExpressContextOptions) => Promise<TrpcContext>;

export type MySpaceMediaRouteDependencies = {
  createContext?: MediaContextFactory;
  getDb?: typeof getDb;
  storagePut?: typeof storagePut;
};

function canReadMySpaceMedia(ctx: TrpcContext): boolean {
  return Boolean(ctx.student || (ctx.user && isAdministrator(ctx.user)));
}

function sendUnauthorized(res: Response, hasUser: boolean): void {
  res.status(hasUser ? 403 : 401).json({
    error: hasUser
      ? "Student or administrator permission required."
      : "Authentication required.",
  });
}

function setPrivateMediaHeaders(res: Response): void {
  res.set({
    "Cache-Control": "private, no-store",
    "Content-Disposition": "inline",
    "Cross-Origin-Resource-Policy": "same-origin",
    "X-Content-Type-Options": "nosniff",
  });
}

export function registerMySpaceMediaRoutes(
  app: Express,
  dependencies: MySpaceMediaRouteDependencies = {},
): void {
  const makeContext = dependencies.createContext ?? createContext;
  const getDatabase = dependencies.getDb ?? getDb;
  const putObject = dependencies.storagePut ?? storagePut;
  const localFallbackInDevelopment = async () =>
    localMySpaceFallbackEnabled() && !(await getDatabase());

  app.post(
    "/api/my-space/upload-book",
    express.raw({ type: "application/pdf", limit: "210mb" }),
    async (req, res) => {
      try {
        const ctx = await makeContext({ req, res, info: {} as any });
        if (!ctx.user || !isAdministrator(ctx.user)) {
          res.status(403).json({ error: "Administrator permission required." });
          return;
        }
        const fileName = path.basename(String(req.query.fileName || "").trim());
        if (!fileName.toLowerCase().endsWith(".pdf")) {
          res.status(400).json({ error: "Please upload a PDF book." });
          return;
        }
        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
          res.status(400).json({ error: "The PDF upload is empty." });
          return;
        }
        if (req.body.length > MAX_MY_SPACE_BOOK_BYTES) {
          res.status(413).json({ error: "The PDF book is larger than the 200 MB limit." });
          return;
        }

        if (await localFallbackInDevelopment()) {
          const stored = await saveLocalMySpaceBook(req.body);
          const localFileName = stored.url.slice("/my-space-local-books/".length);
          res.json({ ...stored, fileName: localFileName, size: req.body.length, mimeType: "application/pdf" });
          return;
        }

        const stored = await putObject(`my-space/books/${ctx.user.id}/${fileName}`, req.body, "application/pdf");
        res.json({ ...stored, fileName, size: req.body.length, mimeType: "application/pdf" });
      } catch (error) {
        res.status(500).json({ error: error instanceof Error ? error.message : "The PDF upload failed." });
      }
    },
  );

  app.post(
    "/api/my-space/upload-image",
    express.raw({ type: "*/*", limit: "12mb" }),
    async (req, res) => {
      try {
        const ctx = await makeContext({ req, res, info: {} as any });
        if (!ctx.user || !isAdministrator(ctx.user)) {
          res.status(403).json({ error: "Administrator permission required." });
          return;
        }
        const fileName = path.basename(String(req.query.fileName || "").trim());
        const mimeType = String(req.query.mimeType || "").trim().toLowerCase();
        if (!SAFE_IMAGE_MIME_TYPES.has(mimeType) || !fileName) {
          res.status(400).json({ error: "Only PNG, JPEG, WebP, and GIF images are accepted." });
          return;
        }
        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
          res.status(400).json({ error: "The image upload is empty." });
          return;
        }
        if (req.body.length > MAX_MY_SPACE_IMAGE_BYTES) {
          res.status(413).json({ error: "The announcement image is larger than the 10 MB limit." });
          return;
        }

        if (await localFallbackInDevelopment()) {
          res.json(await saveLocalMySpaceImage(req.body, mimeType));
          return;
        }

        const stored = await putObject(`my-space/images/${ctx.user.id}/${fileName}`, req.body, mimeType);
        res.json(stored);
      } catch (error) {
        res.status(500).json({ error: error instanceof Error ? error.message : "The image upload failed." });
      }
    },
  );

  app.get("/my-space-local-books/:fileName", async (req, res) => {
    try {
      if (!localMySpaceFallbackEnabled()) {
        res.status(404).end();
        return;
      }
      const ctx = await makeContext({ req, res, info: {} as any });
      if (!canReadMySpaceMedia(ctx)) {
        sendUnauthorized(res, Boolean(ctx.user));
        return;
      }
      const fileName = req.params.fileName;
      if (!SAFE_LOCAL_BOOK_FILE.test(fileName)) {
        res.status(404).end();
        return;
      }
      const data = await readLocalMySpaceBook(fileName);
      if (!data) {
        res.status(404).end();
        return;
      }
      setPrivateMediaHeaders(res);
      res.type("application/pdf").send(data);
    } catch {
      res.status(500).json({ error: "The local PDF could not be opened." });
    }
  });

  app.get("/my-space-local-images/:fileName", async (req, res) => {
    try {
      if (!localMySpaceFallbackEnabled()) {
        res.status(404).end();
        return;
      }
      const ctx = await makeContext({ req, res, info: {} as any });
      if (!canReadMySpaceMedia(ctx)) {
        sendUnauthorized(res, Boolean(ctx.user));
        return;
      }
      const fileName = req.params.fileName;
      if (!SAFE_LOCAL_IMAGE_FILE.test(fileName)) {
        res.status(404).end();
        return;
      }
      const image = await readLocalMySpaceImage(fileName);
      if (!image) {
        res.status(404).end();
        return;
      }
      setPrivateMediaHeaders(res);
      res.type(image.mimeType).send(image.data);
    } catch {
      res.status(500).json({ error: "The local image could not be opened." });
    }
  });
}
