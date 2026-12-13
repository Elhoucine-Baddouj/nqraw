import { describe, expect, it } from "vitest";
import { imageUrlSchema } from "./routers/mySpace";

describe("My Space announcement image URLs", () => {
  it("accepts the relative URL returned by storage uploads", () => {
    expect(imageUrlSchema.safeParse("/manus-storage/my-space/images/announcement.png").success).toBe(true);
  });

  it("accepts generated local fallback image URLs", () => {
    expect(imageUrlSchema.safeParse("/my-space-local-images/123e4567-e89b-12d3-a456-426614174000.png").success).toBe(true);
  });

  it("accepts valid HTTP image URLs", () => {
    expect(imageUrlSchema.safeParse("https://example.com/contest.png").success).toBe(true);
  });

  it("rejects malformed image URLs", () => {
    expect(imageUrlSchema.safeParse("not-a-url").success).toBe(false);
    expect(imageUrlSchema.safeParse("/my-space-local-images/../../secret.png").success).toBe(false);
  });
});
