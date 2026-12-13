import { describe, expect, it } from "vitest";
import { MAX_MY_SPACE_BOOK_BYTES, type MySpaceFeed } from "./mySpace";

describe("My Space", () => {
  it("keeps the PDF book upload limit at 200 MB", () => {
    expect(MAX_MY_SPACE_BOOK_BYTES).toBe(200 * 1024 * 1024);
  });

  it("models announcements and books as separate feed collections", () => {
    const feed: MySpaceFeed = { announcements: [], books: [] };
    expect(feed.announcements).toEqual([]);
    expect(feed.books).toEqual([]);
  });
});
