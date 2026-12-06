import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, rm, access } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { Injectable, Logger } from "@nestjs/common";
import type { PutObjectInput, StorageProvider } from "./storage-provider.interface";

/**
 * Stockage de repli pour le développement local, conformément à l'exigence fonctionnelle
 * du cahier des charges (stockage objet en production, repli disque en dev/CI).
 *
 * N'est jamais utilisé en production (voir configuration.ts : STORAGE_PROVIDER=r2 attendu).
 */
@Injectable()
export class LocalDiskStorageProvider implements StorageProvider {
  private readonly logger = new Logger(LocalDiskStorageProvider.name);
  private readonly root: string;

  constructor(root: string) {
    this.root = resolve(root);
  }

  /** Empêche toute clé de s'échapper de la racine de stockage (même logique anti path-traversal que ZIP-Slip). */
  private resolveSafePath(key: string): string {
    const normalizedKey = key.replace(/\\/g, "/").replace(/^\/+/, "");
    const fullPath = resolve(this.root, normalizedKey);
    if (!fullPath.startsWith(this.root + sep) && fullPath !== this.root) {
      throw new Error(`Unsafe storage key rejected: ${key}`);
    }
    return fullPath;
  }

  async putObject({ key, body }: PutObjectInput): Promise<void> {
    const fullPath = this.resolveSafePath(key);
    await mkdir(dirname(fullPath), { recursive: true });

    await new Promise<void>((resolvePromise, reject) => {
      const writeStream = createWriteStream(fullPath);
      writeStream.on("error", reject);
      writeStream.on("finish", () => resolvePromise());

      if (Buffer.isBuffer(body)) {
        writeStream.end(body);
      } else {
        body.pipe(writeStream);
        body.on("error", reject);
      }
    });

    this.logger.debug(`Stored object at ${fullPath}`);
  }

  async getObjectStream(key: string): Promise<NodeJS.ReadableStream> {
    const fullPath = this.resolveSafePath(key);
    await access(fullPath);
    return createReadStream(fullPath);
  }

  async getReadUrl(key: string): Promise<string> {
    // En dev, la "lecture" passe par un endpoint applicatif dédié qui appelle getObjectStream ;
    // on ne génère pas de vraie URL présignée tant qu'on est en repli disque.
    return `/api/v1/_local-storage/${encodeURIComponent(key)}`;
  }

  async deleteObject(key: string): Promise<void> {
    const fullPath = this.resolveSafePath(key);
    await rm(fullPath, { force: true });
  }
}
