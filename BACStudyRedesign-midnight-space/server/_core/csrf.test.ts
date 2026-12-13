import { describe, expect, it, vi } from "vitest";
import type { Request, Response } from "express";
import { protectApiMutations } from "./csrf";

function request(method: string, headers: Record<string, string> = {}, protocol = "http"): Request {
  const normalizedHeaders = Object.fromEntries(
    Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value]),
  );
  return {
    method,
    protocol,
    headers: normalizedHeaders,
    get: (name: string) => normalizedHeaders[name.toLowerCase()],
  } as unknown as Request;
}

function response() {
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
  return res as unknown as Response & typeof res;
}

describe("API mutation origin protection", () => {
  it("allows a same-origin mutation behind the HTTPS preview proxy", () => {
    const req = request("POST", {
      host: "bac-preview.example.test",
      "x-forwarded-host": "attacker.example.test",
      "x-forwarded-proto": "https",
      origin: "https://bac-preview.example.test",
      "sec-fetch-site": "same-origin",
    });
    const res = response();
    const next = vi.fn();

    protectApiMutations(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });

  it("rejects a mutation initiated by a different origin", () => {
    const req = request("POST", {
      host: "bac-preview.example.test",
      "x-forwarded-proto": "https",
      origin: "https://attacker.example.test",
      "sec-fetch-site": "cross-site",
    });
    const res = response();
    const next = vi.fn();

    protectApiMutations(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ error: "Cross-origin API mutation rejected." });
  });

  it("rejects an origin that matches only the caller-supplied forwarded host", () => {
    const req = request("POST", {
      host: "bac-preview.example.test",
      "x-forwarded-host": "attacker.example.test",
      "x-forwarded-proto": "https",
      origin: "https://attacker.example.test",
      "sec-fetch-site": "cross-site",
    });
    const res = response();
    const next = vi.fn();

    protectApiMutations(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it("uses same-origin Fetch Metadata only when browsers omit Origin", () => {
    const req = request("POST", {
      host: "localhost:3000",
      "sec-fetch-site": "same-origin",
    });
    const res = response();
    const next = vi.fn();

    protectApiMutations(req, res, next);

    expect(next).toHaveBeenCalledOnce();
  });

  it("rejects ambiguous forwarded protocol values", () => {
    const req = request("POST", {
      host: "bac-preview.example.test",
      "x-forwarded-proto": "http, https",
      origin: "https://bac-preview.example.test",
      "sec-fetch-site": "same-origin",
    });
    const res = response();
    const next = vi.fn();

    protectApiMutations(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it("rejects unsafe requests without Origin or same-origin Fetch Metadata", () => {
    const req = request("POST", { host: "bac-preview.example.test", "x-forwarded-proto": "https" });
    const res = response();
    const next = vi.fn();

    protectApiMutations(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it("leaves safe reads unaffected", () => {
    const req = request("GET", {
      host: "bac-preview.example.test",
      origin: "https://attacker.example.test",
      "sec-fetch-site": "cross-site",
    });
    const res = response();
    const next = vi.fn();

    protectApiMutations(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });
});
