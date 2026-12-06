export interface PutObjectInput {
  key: string;
  body: Buffer | NodeJS.ReadableStream;
  contentType: string;
}

export interface StorageProvider {
  /** Écrit un objet sous la clé donnée. */
  putObject(input: PutObjectInput): Promise<void>;

  /** Lit un objet en flux (pour les cas où le serveur doit relire les octets lui-même). */
  getObjectStream(key: string): Promise<NodeJS.ReadableStream>;

  /**
   * URL de lecture temporaire. En production (R2), une vraie URL présignée ;
   * en repli disque local (dev), une URL servie par un endpoint de l'API elle-même.
   */
  getReadUrl(key: string, expiresInSeconds: number): Promise<string>;

  deleteObject(key: string): Promise<void>;
}

export const STORAGE_PROVIDER = "STORAGE_PROVIDER";
