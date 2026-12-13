import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import {
  createProgramAdminToken,
  programAdminConfigurationError,
  programAdminCookieOptions,
  PROGRAM_ADMIN_COOKIE,
  validProgramAdminCredentials,
} from "./programAdminAuth";
import { programRouter } from "./routers/program";
import { mySpaceRouter } from "./routers/mySpace";
import { studentsRouter } from "./routers/students";
import { getStudentByUsername, recordStudentLogin } from "./db";
import { createStudentSessionToken, STUDENT_COOKIE, studentCookieOptions } from "./studentAuth";
import { verifyStudentPassword } from "./studentPassword";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    studentLogin: publicProcedure
      .input(z.object({
        username: z.string().trim().toLowerCase().min(3).max(32).regex(/^[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?$/),
        password: z.string().min(1).max(128),
      }).strict())
      .mutation(async ({ input, ctx }) => {
        const account = await getStudentByUsername(input.username);
        const passwordMatches = account
          ? await verifyStudentPassword(input.password, account.passwordHash)
          : false;
        if (!account || !passwordMatches) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Incorrect username or password." });
        }

        await recordStudentLogin(account.id);
        const token = await createStudentSessionToken(account.id, account.sessionVersion);
        ctx.res.cookie(STUDENT_COOKIE, token, studentCookieOptions(ctx.req));
        return {
          success: true as const,
          student: {
            id: account.id,
            username: account.username,
            fullName: account.fullName,
            email: account.email,
            phoneNumber: account.phoneNumber,
            filiere: account.filiere,
            role: "student" as const,
          },
        };
      }),
    studentLogout: publicProcedure.mutation(({ ctx }) => {
      ctx.res.clearCookie(STUDENT_COOKIE, { ...studentCookieOptions(ctx.req), maxAge: -1 });
      return { success: true as const };
    }),
    adminLogin: publicProcedure
      .input(z.object({ username: z.string(), password: z.string() }))
      .mutation(async ({ input, ctx }) => {
        const configurationError = programAdminConfigurationError();
        if (configurationError) {
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: configurationError });
        }
        if (!validProgramAdminCredentials(input.username, input.password)) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Incorrect administrator credentials." });
        }
        const token = await createProgramAdminToken();
        ctx.res.cookie(PROGRAM_ADMIN_COOKIE, token, programAdminCookieOptions(ctx.req));
        return { success: true as const };
      }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      ctx.res.clearCookie(PROGRAM_ADMIN_COOKIE, { ...programAdminCookieOptions(ctx.req), maxAge: -1 });
        return { success: true } as const;
      }),
    adminLogout: publicProcedure.mutation(({ ctx }) => {
      ctx.res.clearCookie(PROGRAM_ADMIN_COOKIE, { ...programAdminCookieOptions(ctx.req), maxAge: -1 });
      return { success: true as const };
    }),
  }),
  program: programRouter,
  mySpace: mySpaceRouter,
  students: studentsRouter,
});

export type AppRouter = typeof appRouter;
