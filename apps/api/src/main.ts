import "reflect-metadata";
import { join } from "node:path";
import { existsSync } from "node:fs";
import { NestFactory } from "@nestjs/core";
import { ConfigService } from "@nestjs/config";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import type { NestExpressApplication } from "@nestjs/platform-express";
import cookieParser from "cookie-parser";
import type { Request, Response, NextFunction } from "express";
import { AppModule } from "./app.module";
import { HttpExceptionFilter } from "./common/filters/http-exception.filter";
import type { AppConfig } from "./config/configuration";
import { startEmbeddedWorkerIfEnabled } from "./embedded-worker";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService<AppConfig, true>);

  app.use(cookieParser());
  app.useGlobalFilters(new HttpExceptionFilter());
  app.enableCors({ origin: true, credentials: true });

  const embeddedWorkers = startEmbeddedWorkerIfEnabled(app);
  if (embeddedWorkers) {
    app.enableShutdownHooks();
    process.on("SIGTERM", () => void Promise.all(embeddedWorkers.map((worker) => worker.close())));
  }

  // Déploiement de test gratuit (même origine → pas de souci de cookie cross-site) :
  // sert le build de apps/web quand SERVE_WEB_STATIC=true. En dev, le front tourne via Vite.
  if (process.env.SERVE_WEB_STATIC === "true") {
    const webDist = join(process.cwd(), "apps/web/dist");
    if (existsSync(webDist)) {
      app.useStaticAssets(webDist);
      const expressApp = app.getHttpAdapter().getInstance() as import("express").Express;
      expressApp.get("*", (req: Request, res: Response, next: NextFunction) => {
        if (req.path.startsWith("/api")) {
          return next();
        }
        res.sendFile(join(webDist, "index.html"));
      });
    } else {
      console.warn(`[main] SERVE_WEB_STATIC=true but ${webDist} does not exist — build apps/web first.`);
    }
  }

  const swaggerConfig = new DocumentBuilder()
    .setTitle("BAC Study Workspace API")
    .setDescription("API REST — voir docs/architecture/API_DESIGN.md")
    .setVersion("1.0")
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup("api/docs", app, document);

  const port = config.get("port", { infer: true });
  await app.listen(port);
  console.log(`API listening on port ${port} (env: ${config.get("nodeEnv", { infer: true })})`);
}

bootstrap();
