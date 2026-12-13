import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import path from "node:path";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { isProgramCategory, MAX_PROGRAM_UPLOAD_JSON_BYTES } from "../../shared/program";
import { processProgramArchive } from "../programService";
import { registerMySpaceMediaRoutes } from "../mySpaceMediaRoutes";
import { registerStudentSpaceRoutes } from "../studentSpaceRoutes";
import { previewDemoStudentAuthEnabled } from "../previewDemoAuth";
import { protectApiMutations } from "./csrf";
import {
  createProgramAdminToken,
  isAdministrator,
  programAdminConfigurationError,
  PROGRAM_ADMIN_COOKIE,
  programAdminCookieOptions,
  validProgramAdminCredentials,
} from "../programAdminAuth";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  app.use("/api", protectApiMutations);
  app.get("/api/preview-config", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({ demoStudentAuth: previewDemoStudentAuthEnabled() });
  });
  app.post("/api/program/upload-archive", express.raw({ type: "application/zip", limit: "250mb" }), async (req, res) => {
    try {
      const ctx = await createContext({ req, res, info: {} as any });
      if (!ctx.user || !isAdministrator(ctx.user)) {
        res.status(403).json({ error: "Administrator permission required." });
        return;
      }
      const fileName = String(req.query.fileName || "").trim();
      const category = String(req.query.category || "").trim();
      if (!fileName.toLowerCase().endsWith(".zip")) {
        res.status(400).json({ error: "Please upload a .zip file." });
        return;
      }
      if (!isProgramCategory(category)) {
        res.status(400).json({ error: "A valid Program category is required." });
        return;
      }
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({ error: "The uploaded ZIP is empty." });
        return;
      }
      const result = await processProgramArchive({ category, fileName: path.basename(fileName), archive: req.body, updatedBy: ctx.user.id });
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : "The ZIP upload failed." });
    }
  });
  registerMySpaceMediaRoutes(app);
  // ZIP uploads are sent as base64 inside tRPC JSON. Keep enough headroom for
  // the 4/3 base64 expansion plus the surrounding request envelope.
  const uploadBodyLimit = `${MAX_PROGRAM_UPLOAD_JSON_BYTES / 1024 / 1024}mb`;
  app.use(express.json({ limit: uploadBodyLimit }));
  app.use(express.urlencoded({ limit: uploadBodyLimit, extended: true }));
  registerStudentSpaceRoutes(app);
  app.use((error: any, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (error?.type === "entity.too.large") {
      res.status(413).json({ error: "The upload is too large for the server request limit." });
      return;
    }
    next(error);
  });
  app.get("/api/auth/me", async (req, res) => {
    try {
      const ctx = await createContext({ req, res, info: {} as any });
      if (!ctx.student) {
        res.status(401).json({ error: "Student session required." });
        return;
      }
      res.json({
        id: ctx.student.id,
        username: ctx.student.username,
        fullName: ctx.student.fullName,
        email: ctx.student.email,
        phoneNumber: ctx.student.phoneNumber,
        filiere: ctx.student.filiere,
        role: "student",
      });
    } catch {
      res.status(500).json({ error: "Could not load the student profile." });
    }
  });
  app.post("/api/program-admin/login", async (req, res) => {
    const configurationError = programAdminConfigurationError();
    if (configurationError) {
      res.status(503).json({ error: configurationError });
      return;
    }
    const username = typeof req.body?.username === "string" ? req.body.username : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!validProgramAdminCredentials(username, password)) {
      res.status(401).json({ error: "Incorrect administrator credentials." });
      return;
    }
    try {
      const token = await createProgramAdminToken();
      res.cookie(PROGRAM_ADMIN_COOKIE, token, programAdminCookieOptions(req));
      res.json({ success: true });
    } catch {
      res.status(503).json({ error: "Administrator login is not configured." });
    }
  });
  registerStorageProxy(app);
  registerOAuthRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
