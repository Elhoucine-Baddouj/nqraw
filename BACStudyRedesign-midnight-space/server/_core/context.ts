import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import type { StudentIdentity } from "../../drizzle/schema";
import { getUserByOpenId } from "../db";
import { isProgramAdminRequest } from "../programAdminAuth";
import { authenticateStudentRequest } from "../studentAuth";
import { ENV } from "./env";
import { sdk } from "./sdk";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
  student: StudentIdentity | null;
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;
  let student: StudentIdentity | null = null;

  if (await isProgramAdminRequest(opts.req)) {
    let ownerProfile;
    if (ENV.ownerOpenId) {
      try {
        ownerProfile = await getUserByOpenId(ENV.ownerOpenId);
      } catch {
        ownerProfile = undefined;
      }
    }
    user = ownerProfile
      ? { ...ownerProfile, role: "admin", loginMethod: "program-admin" }
      : {
          id: 0,
          openId: "program-admin",
          name: null,
          email: null,
          loginMethod: "program-admin",
          role: "admin",
          createdAt: new Date(0),
          updatedAt: new Date(0),
          lastSignedIn: new Date(0),
        };
  } else {
    try {
      user = await sdk.authenticateRequest(opts.req);
    } catch (error) {
      // Authentication is optional for public procedures.
      user = null;
    }
  }

  // Student sessions remain independent of OAuth/program-admin sessions.
  student = await authenticateStudentRequest(opts.req);

  return {
    req: opts.req,
    res: opts.res,
    user,
    student,
  };
}
