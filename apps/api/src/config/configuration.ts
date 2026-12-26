export interface AppConfig {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  sessionSigningSecret: string;
  allowPreviewLogin: boolean;
  webOrigin: string;
  redisUrl: string;
  storage: {
    provider: "local_disk" | "r2";
    localDiskRoot: string;
    r2: {
      accountId: string;
      accessKeyId: string;
      secretAccessKey: string;
      bucket: string;
    };
  };
  google: {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
    configured: boolean;
  };
  smtp: {
    host: string;
    port: number;
    user: string;
    pass: string;
    from: string;
    configured: boolean;
  };
  /** Privilégié sur SMTP : certains hébergeurs cloud (Render) bloquent les connexions SMTP
   * sortantes vers Gmail quel que soit le port ; Resend envoie par API HTTP (port 443). */
  resend: {
    apiKey: string;
    from: string;
    configured: boolean;
  };
  gemini: {
    apiKey: string;
    model: string;
    configured: boolean;
  };
  /** Boîte aux lettres fixe recevant les messages du formulaire "Contacter l'administration". */
  contactAdminEmail: string;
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

  const googleClientId = process.env.GOOGLE_CLIENT_ID ?? "";
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET ?? "";
  const googleRedirectUri = process.env.GOOGLE_REDIRECT_URI ?? "";

  return {
    nodeEnv,
    port: Number(process.env.PORT ?? 4000),
    databaseUrl: required("DATABASE_URL"),
    sessionSigningSecret: required("SESSION_SIGNING_SECRET"),
    allowPreviewLogin,
    webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:5173",
    redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
    storage: {
      provider: (process.env.STORAGE_PROVIDER as "local_disk" | "r2") ?? "local_disk",
      localDiskRoot: process.env.STORAGE_LOCAL_DISK_ROOT ?? "./storage-local",
      r2: {
        accountId: process.env.R2_ACCOUNT_ID ?? "",
        accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
        bucket: process.env.R2_BUCKET ?? "",
      },
    },
    google: {
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      redirectUri: googleRedirectUri,
      configured: Boolean(googleClientId && googleClientSecret && googleRedirectUri),
    },
    smtp: {
      host: process.env.SMTP_HOST ?? "",
      port: Number(process.env.SMTP_PORT ?? 587),
      user: process.env.SMTP_USER ?? "",
      pass: process.env.SMTP_PASS ?? "",
      from: process.env.SMTP_FROM ?? "no-reply@bac-study-workspace.local",
      configured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
    },
    resend: {
      apiKey: process.env.RESEND_API_KEY ?? "",
      from: process.env.RESEND_FROM ?? "BAC Study Workspace <onboarding@resend.dev>",
      configured: Boolean(process.env.RESEND_API_KEY),
    },
    gemini: {
      apiKey: process.env.GEMINI_API_KEY ?? "",
      model: process.env.GEMINI_MODEL ?? "gemini-flash-lite-latest",
      configured: Boolean(process.env.GEMINI_API_KEY),
    },
    contactAdminEmail: process.env.CONTACT_ADMIN_EMAIL ?? "latifferan3@gmail.com",
  };
}
