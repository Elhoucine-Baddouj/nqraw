import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { PROGRAM_CATEGORIES, type ProgramCategory } from "../../shared/program";
import { getProgramCatalog, getProgramFileById, listProgramCategoryStatus } from "../db";
import { uploadProgramArchive } from "../programService";
import { storagePresignPut, storageRead } from "../storage";
import { adminProcedure, publicProcedure, router } from "../_core/trpc";

const categorySchema = z.enum(PROGRAM_CATEGORIES);
export const programRouter = router({
  catalog: publicProcedure
    .input(z.object({ category: categorySchema }))
    .query(({ input }) => getProgramCatalog(input.category as ProgramCategory)),
  file: publicProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .query(async ({ input }) => {
      const file = await getProgramFileById(input.id);
      if (!file) throw new TRPCError({ code: "NOT_FOUND", message: "Program file not found." });
      try {
        const data = await storageRead(file.storageKey);
        return {
          name: file.name,
          mimeType: file.mimeType,
          dataBase64: data.toString("base64"),
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "The program file could not be read from storage.",
          cause: error,
        });
      }
    }),
  status: adminProcedure.query(() => listProgramCategoryStatus()),
  prepareUpload: adminProcedure
    .input(z.object({ fileName: z.string().trim().min(1).max(255) }))
    .mutation(({ input, ctx }) => storagePresignPut(`program-upload/${ctx.user.id}/${input.fileName}`)),
  upload: adminProcedure
    .input(z.object({
      category: categorySchema,
      fileName: z.string().trim().min(1).max(255),
      archiveKey: z.string().trim().min(1).max(512),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        return await uploadProgramArchive({
          ...input,
          updatedBy: ctx.user.id,
        });
      } catch (error) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: error instanceof Error ? error.message : "The ZIP could not be processed.",
          cause: error,
        });
      }
    }),
});
