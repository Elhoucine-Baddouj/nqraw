import type { Express } from "express";
import express from "express";
import { Readable } from "node:stream";
import { ENV } from "./env";
import { isLocalStorageKey, storageRead, storageWriteLocal } from "../storage";

export function setInlineStorageHeaders(
  res: { set(name: string, value: string): unknown },
  headers: Headers,
) {
  res.set("Cache-Control", "private, max-age=300");
  res.set("Content-Disposition", "inline");
  const contentType = headers.get("content-type");
  const contentLength = headers.get("content-length");
  if (contentType) res.set("Content-Type", contentType);
  if (contentLength) res.set("Content-Length", contentLength);
}

export function registerStorageProxy(app: Express) {
  app.put("/manus-storage-upload/*", express.raw({ type: "*/*", limit: "250mb" }), async (req, res) => {
    const key = (req.params as Record<string, string>)[0];
    if (!key || !isLocalStorageKey(key)) {
      res.status(400).send("Invalid local storage key");
      return;
    }
    try {
      const body = req.body;
      if (!Buffer.isBuffer(body) || body.length === 0) {
        res.status(400).send("Empty storage upload");
        return;
      }
      await storageWriteLocal(key, body);
      res.status(200).end();
    } catch (err) {
      console.error("[StorageProxy] local upload failed:", err);
      res.status(500).send("Local storage upload failed");
    }
  });

  app.get("/manus-storage/*", async (req, res) => {
    const key = (req.params as Record<string, string>)[0];
    if (!key) {
      res.status(400).send("Missing storage key");
      return;
    }

    try {
      if (isLocalStorageKey(key)) {
        const data = await storageRead(key);
        res.set("Cache-Control", "private, max-age=300");
        res.set("Content-Disposition", "inline");
        res.set("Content-Type", "application/octet-stream");
        res.set("Content-Length", String(data.length));
        res.status(200).send(data);
        return;
      }

      if (!ENV.forgeApiUrl || !ENV.forgeApiKey) {
        res.status(500).send("Storage proxy not configured");
        return;
      }

      const forgeUrl = new URL(
        "v1/storage/presign/get",
        ENV.forgeApiUrl.replace(/\/+$/, "") + "/",
      );
      forgeUrl.searchParams.set("path", key);

      const forgeResp = await fetch(forgeUrl, {
        headers: { Authorization: `Bearer ${ENV.forgeApiKey}` },
      });

      if (!forgeResp.ok) {
        const body = await forgeResp.text().catch(() => "");
        console.error(`[StorageProxy] forge error: ${forgeResp.status} ${body}`);
        res.status(502).send("Storage backend error");
        return;
      }

      const { url } = (await forgeResp.json()) as { url: string };
      if (!url) {
        res.status(502).send("Empty signed URL from backend");
        return;
      }

      const fileResp = await fetch(url);
      if (!fileResp.ok) {
        console.error(`[StorageProxy] object fetch error: ${fileResp.status}`);
        res.status(502).send("Stored file could not be read");
        return;
      }

      setInlineStorageHeaders(res, fileResp.headers);

      if (fileResp.body) {
        Readable.fromWeb(fileResp.body as never).pipe(res);
      } else {
        res.end(Buffer.from(await fileResp.arrayBuffer()));
      }
    } catch (err) {
      console.error("[StorageProxy] failed:", err);
      res.status(502).send("Storage proxy error");
    }
  });
}
