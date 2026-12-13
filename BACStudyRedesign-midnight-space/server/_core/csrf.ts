import type { NextFunction, Request, Response } from "express";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function requestProtocol(req: Request): string | null {
  const forwardedProto = req.headers["x-forwarded-proto"];
  if (forwardedProto === undefined) return req.protocol;
  if (Array.isArray(forwardedProto)) return null;

  // The current Preview ingress overwrites this header with the external scheme.
  const normalized = forwardedProto.trim().toLowerCase();
  return normalized === "http" || normalized === "https" ? normalized : null;
}

function expectedRequestOrigin(req: Request): string | null {
  const protocol = requestProtocol(req);
  // Use the request's Host authority: the Preview ingress forwards caller-supplied X-Forwarded-Host unchanged.
  const host = req.get("host");
  if (!protocol || !host) return null;

  try {
    return new URL(`${protocol}://${host}`).origin;
  } catch {
    return null;
  }
}

function matchesExpectedOrigin(origin: string, expected: string): boolean {
  try {
    return new URL(origin).origin === expected;
  } catch {
    return false;
  }
}

/**
 * The frontend and API are served from one origin. HTTPS Preview embeds this app
 * in a cross-site iframe, so its cookies need SameSite=None; reject cross-origin
 * state-changing requests here rather than relying on SameSite for CSRF defense.
 */
export function protectApiMutations(req: Request, res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const fetchSite = req.get("sec-fetch-site")?.trim().toLowerCase();
  const origin = req.get("origin");
  const expected = expectedRequestOrigin(req);
  const allowed = expected !== null && (
    (origin !== undefined && matchesExpectedOrigin(origin, expected)) ||
    (origin === undefined && fetchSite === "same-origin")
  );

  if (!allowed || fetchSite === "cross-site") {
    res.status(403).json({ error: "Cross-origin API mutation rejected." });
    return;
  }
  next();
}
