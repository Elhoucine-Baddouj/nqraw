import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createLocalMySpaceBook,
  createLocalMySpaceAnnouncement,
  deleteLocalMySpaceBook,
  deleteLocalMySpaceAnnouncement,
  getLocalMySpaceBooks,
  getLocalMySpaceAnnouncements,
  readLocalMySpaceBook,
  readLocalMySpaceImage,
  saveLocalMySpaceBook,
  saveLocalMySpaceImage,
  updateLocalMySpaceBook,
  updateLocalMySpaceAnnouncement,
} from "./localMySpaceStore";

let dataDirectory = "";
let previousDataDirectory: string | undefined;

beforeEach(async () => {
  dataDirectory = await mkdtemp(path.join(os.tmpdir(), "my-space-local-"));
  previousDataDirectory = process.env.MY_SPACE_LOCAL_DATA_DIR;
  process.env.MY_SPACE_LOCAL_DATA_DIR = dataDirectory;
});

afterEach(async () => {
  if (previousDataDirectory === undefined) delete process.env.MY_SPACE_LOCAL_DATA_DIR;
  else process.env.MY_SPACE_LOCAL_DATA_DIR = previousDataDirectory;
  await rm(dataDirectory, { recursive: true, force: true });
});

describe("preview-local My Space storage", () => {
  it("persists announcements and supports edit and delete", async () => {
    const created = await createLocalMySpaceAnnouncement({
      title: "Hi",
      body: "Good morning",
      publishedBy: 7,
    });

    expect(created.id).toBe(1);
    expect(created.imageUrl).toBeNull();
    expect((await getLocalMySpaceAnnouncements()).map(item => item.title)).toEqual(["Hi"]);

    await updateLocalMySpaceAnnouncement({
      id: created.id,
      title: "Updated",
      body: "New message",
      imageUrl: "/my-space-local-images/123e4567-e89b-12d3-a456-426614174000.png",
    });
    expect((await getLocalMySpaceAnnouncements())[0]).toMatchObject({
      title: "Updated",
      body: "New message",
      imageUrl: "/my-space-local-images/123e4567-e89b-12d3-a456-426614174000.png",
    });

    await deleteLocalMySpaceAnnouncement(created.id);
    expect(await getLocalMySpaceAnnouncements()).toEqual([]);
  });

  it("stores an uploaded image and serves it only by a safe generated filename", async () => {
    const bytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]);
    const stored = await saveLocalMySpaceImage(bytes, "image/png");
    const fileName = stored.url.split("/").at(-1) || "";

    expect(stored.url).toMatch(/^\/my-space-local-images\/[0-9a-f-]+\.png$/i);
    expect(await readLocalMySpaceImage(fileName)).toEqual({ data: bytes, mimeType: "image/png" });
    expect(await readLocalMySpaceImage("../../announcements.json")).toBeNull();
  });

  it("stores and serves local PDFs and keeps book metadata available for the library", async () => {
    const pdfBytes = Buffer.from("%PDF-1.4\npreview book");
    const stored = await saveLocalMySpaceBook(pdfBytes);
    const fileName = stored.url.split("/").at(-1) || "";
    const book = await createLocalMySpaceBook({
      title: "Preview PDF",
      description: "Saved to this server instance",
      storageKey: stored.key,
      url: stored.url,
      mimeType: "application/pdf",
      size: pdfBytes.length,
      publishedBy: 7,
    });

    expect(stored.url).toMatch(/^\/my-space-local-books\/[0-9a-f-]+\.pdf$/i);
    expect(await readLocalMySpaceBook(fileName)).toEqual(pdfBytes);
    expect((await getLocalMySpaceBooks())[0]).toMatchObject({ id: book.id, title: "Preview PDF" });

    await updateLocalMySpaceBook({ id: book.id, title: "Updated PDF", description: "Updated" });
    expect((await getLocalMySpaceBooks())[0]).toMatchObject({ title: "Updated PDF", description: "Updated" });

    await deleteLocalMySpaceBook(book.id);
    expect(await getLocalMySpaceBooks()).toEqual([]);
    expect(await readLocalMySpaceBook(fileName)).toBeNull();
    expect(await readLocalMySpaceBook("../../announcements.json")).toBeNull();
  });
});
