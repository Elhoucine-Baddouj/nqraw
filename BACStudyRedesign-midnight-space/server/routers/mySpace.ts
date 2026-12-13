import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createMySpaceAnnouncement, createMySpaceBook, deleteMySpaceAnnouncement, deleteMySpaceBook, getMySpaceAdminContent, getMySpaceFeed, updateMySpaceAnnouncement, updateMySpaceBook } from "../db";
import { adminProcedure, publicProcedure, router } from "../_core/trpc";

const localMySpaceImageUrl = /^\/my-space-local-images\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:png|jpe?g|webp|gif)$/i;

export const imageUrlSchema = z.string().trim().max(2_000).refine(value => {
  if (value === "" || value.startsWith("/manus-storage/") || localMySpaceImageUrl.test(value)) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}, "Enter a valid image URL or upload an image file.");

export const mySpaceRouter = router({
  feed: publicProcedure.query(() => getMySpaceFeed()),
  adminContent: adminProcedure.query(() => getMySpaceAdminContent()),
  publishAnnouncement: adminProcedure
    .input(z.object({
      title: z.string().trim().min(1).max(255),
      body: z.string().trim().min(1).max(20_000),
      imageUrl: imageUrlSchema.optional(),
    }))
    .mutation(({ input, ctx }) => createMySpaceAnnouncement({ ...input, publishedBy: ctx.user.id })),
  publishBook: adminProcedure
    .input(z.object({
      title: z.string().trim().min(1).max(255),
      description: z.string().trim().max(2_000).optional().or(z.literal("")),
      storageKey: z.string().trim().min(1).max(1_024),
      url: z.string().trim().min(1).max(2_000),
      mimeType: z.literal("application/pdf"),
      size: z.number().int().positive().max(200 * 1024 * 1024),
    }))
    .mutation(async ({ input, ctx }) => {
      try {
        return await createMySpaceBook({ ...input, publishedBy: ctx.user.id });
      } catch (error) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: error instanceof Error ? error.message : "The book could not be published.",
          cause: error,
        });
      }
    }),
  updateAnnouncement: adminProcedure
    .input(z.object({
      id: z.number().int().positive(),
      title: z.string().trim().min(1).max(255),
      body: z.string().trim().min(1).max(20_000),
      imageUrl: imageUrlSchema.optional(),
    }))
    .mutation(({ input }) => updateMySpaceAnnouncement(input)),
  deleteAnnouncement: adminProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(({ input }) => deleteMySpaceAnnouncement(input.id)),
  updateBook: adminProcedure
    .input(z.object({
      id: z.number().int().positive(),
      title: z.string().trim().min(1).max(255),
      description: z.string().trim().max(2_000).optional().or(z.literal("")),
    }))
    .mutation(({ input }) => updateMySpaceBook(input)),
  deleteBook: adminProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(({ input }) => deleteMySpaceBook(input.id)),
});
