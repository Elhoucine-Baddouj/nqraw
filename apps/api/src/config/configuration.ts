export interface AppConfig {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  sessionSigningSecret: string;
  allowPreviewLogin: boolean;
  storage: {
    provider: "local_disk" | "r2";
    localDiskRoot: string;
  };
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function loadConfig(): AppConfig {
  const nodeEnv = process.env.NODE_ENV ?? "development";
  const allowPreviewLogin = process.env.ALLOW_PREVIEW_LOGIN === "true";

  if (nodeEnv === "production" && allowPreviewLogin) {
    // Garde-fou explicite : exigence du cahier des charges, section 7 et checklist.
    throw new Error(
      "ALLOW_PREVIEW_LOGIN must never be true in production. Refusing to start.",
    );
  }

  return {
    nodeEnv,
    port: Number(process.env.PORT ?? 4000),
    databaseUrl: required("DATABASE_URL"),
    sessionSigningSecret: required("SESSION_SIGNING_SECRET"),
    allowPreviewLogin,
    storage: {
      provider: (process.env.STORAGE_PROVIDER as "local_disk" | "r2") ?? "local_disk",
      localDiskRoot: process.env.STORAGE_LOCAL_DISK_ROOT ?? "./storage-local",
    },
  };
}
