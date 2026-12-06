import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Test } from "@nestjs/testing";
import { type INestApplication } from "@nestjs/common";
import cookieParser from "cookie-parser";
import request from "supertest";
import { AppModule } from "../src/app.module";

/**
 * Test d'intégration sur base réelle (pas de mock), conformément à TESTING_STRATEGY.md §2.
 * Nécessite une base PostgreSQL migrée joignable via DATABASE_URL (voir docker/docker-compose.yml)
 * et un compte élève seedé pour les identifiants ci-dessous avant exécution.
 *
 * À remplacer par une orchestration Testcontainers dédiée une fois Docker disponible sur la
 * machine de CI (voir note de scaffolding : Docker n'est pas installé sur cette machine de dev).
 */
describe.skipIf(!process.env.DATABASE_URL)("Auth flow (student)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("rejects an unknown username", async () => {
    const server = app.getHttpServer();
    const res = await request(server)
      .post("/api/v1/auth/student/login")
      .send({ username: "does-not-exist", password: "whatever-12345" });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("rejects /me without a session cookie", async () => {
    const server = app.getHttpServer();
    const res = await request(server).get("/api/v1/auth/student/me");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("NOT_AUTHENTICATED");
  });
});
