export const MAX_MY_SPACE_BOOK_BYTES = 200 * 1024 * 1024;
export const MAX_MY_SPACE_IMAGE_BYTES = 10 * 1024 * 1024;

export type MySpaceAnnouncementItem = {
  id: number;
  kind: "announcement";
  title: string;
  body: string;
  imageUrl: string | null;
  publishedAtMs: number;
};

export type MySpaceBookItem = {
  id: number;
  kind: "book";
  title: string;
  description: string | null;
  url: string;
  mimeType: string;
  size: number;
  publishedAtMs: number;
};

export type MySpaceFeed = {
  announcements: MySpaceAnnouncementItem[];
  books: MySpaceBookItem[];
};
