// Preconfigured storage helpers for Manus WebDev templates
// Uploads via the Manus API presigned URL to S3 (PUT direct).
// Downloads return /manus-storage/{key} paths served via 307 redirect.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import crypto from "node:crypto";
import path from "node:path";
import { ENV } from "./_core/env";

const LOCAL_STORAGE_PREFIX = "local/storage/";

function localStorageDirectory(): string {
  return path.resolve(
    process.env.LOCAL_STORAGE_DIR || path.join(process.cwd(), ".local-data", "storage"),
  );
}

function localStoragePath(key: string): string {
  const normalized = key.replace(/^\/+/, "");
  if (!normalized.startsWith(LOCAL_STORAGE_PREFIX) || normalized.includes("..")) {
    throw new Error("Invalid local storage key.");
  }
  const target = path.resolve(localStorageDirectory(), normalized.slice(LOCAL_STORAGE_PREFIX.length));
  const root = path.resolve(localStorageDirectory());
  if (target !== root && !target.startsWith(`${root}${path.sep}`)) {
    throw new Error("Invalid local storage path.");
  }
  return target;
}

function localStorageEnabled(): boolean {
  return !ENV.forgeApiUrl || !ENV.forgeApiKey;
}

export function isLocalStorageKey(key: string): boolean {
  return key.replace(/^\/+/, "").startsWith(LOCAL_STORAGE_PREFIX);
}

function localStorageKey(relKey: string): string {
  const normalized = relKey.replace(/^\/+/, "").replaceAll("\\", "/");
  if (!normalized || normalized.includes("..")) throw new Error("Invalid storage key.");
  return `${LOCAL_STORAGE_PREFIX}${normalized}`;
}

export async function storageWriteLocal(key: string, data: Buffer | Uint8Array | string): Promise<void> {
  const target = localStoragePath(key);
  await mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
  await writeFile(target, data, { mode: 0o600 });
}

function getForgeConfig() {
  const forgeUrl = ENV.forgeApiUrl;
  const forgeKey = ENV.forgeApiKey;

  if (!forgeUrl || !forgeKey) {
    throw new Error(
      "Storage config missing: set MANUS_API_URL and MANUS_API_KEY",
    );
  }

  return { forgeUrl: forgeUrl.replace(/\/+$/, ""), forgeKey };
}

function normalizeKey(relKey: string): string {
  return relKey.replace(/^\/+/, "");
}

function appendHashSuffix(relKey: string): string {
  const hash = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  const lastDot = relKey.lastIndexOf(".");
  if (lastDot === -1) return `${relKey}_${hash}`;
  return `${relKey.slice(0, lastDot)}_${hash}${relKey.slice(lastDot)}`;
}

export async function storagePut(
  relKey: string,
  data: Buffer | Uint8Array | string,
  contentType = "application/octet-stream",
): Promise<{ key: string; url: string }> {
  if (localStorageEnabled()) {
    const key = localStorageKey(relKey);
    await storageWriteLocal(key, data);
    return { key, url: `/manus-storage/${key}` };
  }
  const upload = await storagePresignPut(relKey);
  const blob =
    typeof data === "string"
      ? new Blob([data], { type: contentType })
      : new Blob([data as any], { type: contentType });
  const uploadResp = await fetch(upload.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: blob,
  });
  if (!uploadResp.ok) {
    throw new Error(`Storage upload to S3 failed (${uploadResp.status})`);
  }
  return { key: upload.key, url: `/manus-storage/${upload.key}` };
}

export async function storagePresignPut(relKey: string): Promise<{ key: string; uploadUrl: string }> {
  if (localStorageEnabled()) {
    const key = localStorageKey(appendHashSuffix(normalizeKey(relKey)));
    return { key, uploadUrl: `/manus-storage-upload/${key}` };
  }
  const { forgeUrl, forgeKey } = getForgeConfig();
  const key = appendHashSuffix(normalizeKey(relKey));

  // 1. Get presigned PUT URL from Forge
  const presignUrl = new URL("v1/storage/presign/put", forgeUrl + "/");
  presignUrl.searchParams.set("path", key);

  const presignResp = await fetch(presignUrl, {
    headers: { Authorization: `Bearer ${forgeKey}` },
  });

  if (!presignResp.ok) {
    const msg = await presignResp.text().catch(() => presignResp.statusText);
    throw new Error(`Storage presign failed (${presignResp.status}): ${msg}`);
  }

  const { url: s3Url } = (await presignResp.json()) as { url: string };
  if (!s3Url) throw new Error("Forge returned empty presign URL");
  return { key, uploadUrl: s3Url };
}

export async function storageGet(relKey: string): Promise<{ key: string; url: string }> {
  const key = normalizeKey(relKey);
  return { key, url: `/manus-storage/${key}` };
}

export async function storageGetSignedUrl(relKey: string): Promise<string> {
  if (localStorageEnabled()) return `/manus-storage/${relKey.replace(/^\/+/, "")}`;
  const { forgeUrl, forgeKey } = getForgeConfig();
  const key = normalizeKey(relKey);

  const getUrl = new URL("v1/storage/presign/get", forgeUrl + "/");
  getUrl.searchParams.set("path", key);

  const resp = await fetch(getUrl, {
    headers: { Authorization: `Bearer ${forgeKey}` },
  });

  if (!resp.ok) {
    const msg = await resp.text().catch(() => resp.statusText);
    throw new Error(`Storage signed URL failed (${resp.status}): ${msg}`);
  }

  const { url } = (await resp.json()) as { url: string };
  return url;
}

export async function storageRead(relKey: string): Promise<Buffer> {
  if (localStorageEnabled()) return readFile(localStoragePath(relKey));
  const signedUrl = await storageGetSignedUrl(relKey);
  const response = await fetch(signedUrl);
  if (!response.ok) {
    throw new Error(`Stored file read failed (${response.status})`);
  }
  return Buffer.from(await response.arrayBuffer());
}
