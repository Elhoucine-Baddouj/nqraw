import { randomUUID } from "node:crypto";
import { ConflictException, Inject, Injectable, NotFoundException, PayloadTooLargeException, UnsupportedMediaTypeException } from "@nestjs/common";
import { count, desc, eq } from "drizzle-orm";
import { DATABASE_CONNECTION } from "../../database/database.module";
import {
  announcements,
  auditLog,
  pdfLibraryItems,
  type Announcement,
  type Database,
  type PdfLibraryItem,
} from "@bac/db";
import { STORAGE_PROVIDER, type StorageProvider } from "@bac/storage";
import {
  ACCEPTED_ANNOUNCEMENT_IMAGE_MIME_TYPES,
  ACCEPTED_PDF_MIME_TYPE,
  FILE_LIMITS,
  announcementImageStorageKey,
  pdfLibraryItemStorageKey,
  type AdminPaginationQuery,
  type AnnouncementUpdateInput,
  type PdfLibraryItemUpdateInput,
} from "@bac/shared";
import { MIME_TO_EXTENSION, sniffMimeType } from "../../common/mime/mime-sniff";

export interface UploadedFileInput {
  originalName: string;
  buffer: Buffer;
}

@Injectable()
export class NewsService {
  constructor(
    @Inject(DATABASE_CONNECTION) private readonly db: Database,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
  ) {}

  async getFeed(): Promise<{ announcements: Announcement[]; pdfBooks: PdfLibraryItem[] }> {
    const [feedAnnouncements, pdfBooks] = await Promise.all([
      this.db.select().from(announcements).orderBy(desc(announcements.createdAt)),
      this.db.select().from(pdfLibraryItems).orderBy(desc(pdfLibraryItems.createdAt)),
    ]);
    return { announcements: feedAnnouncements, pdfBooks };
  }

  private async recordAudit(actorAdminId: string, action: string, targetType: string, targetId: string, metadata: Record<string, unknown> = {}) {
    await this.db.insert(auditLog).values({ actorAdminId, action, targetType, targetId, metadata });
  }

  // --- Announcements -------------------------------------------------------

  async listAnnouncements(query: AdminPaginationQuery): Promise<{ items: Announcement[]; total: number; page: number; pageSize: number }> {
    const [items, [{ value: total }]] = await Promise.all([
      this.db
        .select()
        .from(announcements)
        .orderBy(desc(announcements.createdAt))
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      this.db.select({ value: count() }).from(announcements),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async getAnnouncementOrThrow(id: string): Promise<Announcement> {
    const [row] = await this.db.select().from(announcements).where(eq(announcements.id, id)).limit(1);
    if (!row) {
      throw new NotFoundException({ error: { code: "ANNOUNCEMENT_NOT_FOUND", message: "Announcement not found" } });
    }
    return row;
  }

  async createAnnouncement(
    input: { title: string; message: string },
    image: UploadedFileInput | undefined,
    adminId: string,
  ): Promise<Announcement> {
    const id = randomUUID();
    let imageStorageKey: string | null = null;
    if (image) {
      const mimeType = sniffMimeType(image.buffer);
      if (!mimeType || !(ACCEPTED_ANNOUNCEMENT_IMAGE_MIME_TYPES as readonly string[]).includes(mimeType)) {
        throw new UnsupportedMediaTypeException({
          error: { code: "UNSUPPORTED_FILE_TYPE", message: "The image must be a PNG, JPEG, WebP or GIF file" },
        });
      }
      if (image.buffer.length > FILE_LIMITS.announcementImage.maxBytes) {
        throw new PayloadTooLargeException({
          error: { code: "FILE_TOO_LARGE", message: `Images cannot exceed ${Math.floor(FILE_LIMITS.announcementImage.maxBytes / 1024 / 1024)} MB` },
        });
      }
      const extension = MIME_TO_EXTENSION[mimeType];
      imageStorageKey = announcementImageStorageKey(id, extension);
      await this.storage.putObject({ key: imageStorageKey, body: image.buffer, contentType: mimeType });
    }

    const [row] = await this.db
      .insert(announcements)
      .values({ id, title: input.title, message: input.message, imageStorageKey, createdByAdminId: adminId })
      .returning();
    await this.recordAudit(adminId, "announcement.created", "announcement", row.id, { title: row.title });
    return row;
  }

  async updateAnnouncement(id: string, input: AnnouncementUpdateInput, adminId: string): Promise<Announcement> {
    await this.getAnnouncementOrThrow(id);
    const [row] = await this.db
      .update(announcements)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(announcements.id, id))
      .returning();
    await this.recordAudit(adminId, "announcement.updated", "announcement", id, { fields: Object.keys(input) });
    return row;
  }

  async deleteAnnouncement(id: string, adminId: string): Promise<void> {
    const row = await this.getAnnouncementOrThrow(id);
    await this.db.delete(announcements).where(eq(announcements.id, id));
    if (row.imageStorageKey) {
      await this.storage.deleteObject(row.imageStorageKey);
    }
    await this.recordAudit(adminId, "announcement.deleted", "announcement", id, { title: row.title });
  }

  // --- PDF library -----------------------------------------------------------

  async listPdfLibrary(query: AdminPaginationQuery): Promise<{ items: PdfLibraryItem[]; total: number; page: number; pageSize: number }> {
    const [items, [{ value: total }]] = await Promise.all([
      this.db
        .select()
        .from(pdfLibraryItems)
        .orderBy(desc(pdfLibraryItems.createdAt))
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      this.db.select({ value: count() }).from(pdfLibraryItems),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async getPdfLibraryItemOrThrow(id: string): Promise<PdfLibraryItem> {
    const [row] = await this.db.select().from(pdfLibraryItems).where(eq(pdfLibraryItems.id, id)).limit(1);
    if (!row) {
      throw new NotFoundException({ error: { code: "PDF_BOOK_NOT_FOUND", message: "PDF book not found" } });
    }
    return row;
  }

  async createPdfLibraryItem(input: { title: string; description?: string }, file: UploadedFileInput, adminId: string): Promise<PdfLibraryItem> {
    const mimeType = sniffMimeType(file.buffer);
    if (mimeType !== ACCEPTED_PDF_MIME_TYPE) {
      throw new UnsupportedMediaTypeException({ error: { code: "UNSUPPORTED_FILE_TYPE", message: "The book must be a PDF file" } });
    }
    if (file.buffer.length > FILE_LIMITS.pdfLibraryItem.maxBytes) {
      throw new PayloadTooLargeException({
        error: { code: "FILE_TOO_LARGE", message: `Books cannot exceed ${Math.floor(FILE_LIMITS.pdfLibraryItem.maxBytes / 1024 / 1024)} MB` },
      });
    }

    const id = randomUUID();
    const storageKey = pdfLibraryItemStorageKey(id, "pdf");
    await this.storage.putObject({ key: storageKey, body: file.buffer, contentType: ACCEPTED_PDF_MIME_TYPE });

    const [row] = await this.db
      .insert(pdfLibraryItems)
      .values({
        id,
        title: input.title,
        description: input.description || null,
        storageKey,
        sizeBytes: file.buffer.length,
        createdByAdminId: adminId,
      })
      .returning();
    await this.recordAudit(adminId, "pdf_library.created", "pdf_library_item", row.id, { title: row.title });
    return row;
  }

  async updatePdfLibraryItem(id: string, input: PdfLibraryItemUpdateInput, adminId: string): Promise<PdfLibraryItem> {
    await this.getPdfLibraryItemOrThrow(id);
    const [row] = await this.db
      .update(pdfLibraryItems)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(pdfLibraryItems.id, id))
      .returning();
    await this.recordAudit(adminId, "pdf_library.updated", "pdf_library_item", id, { fields: Object.keys(input) });
    return row;
  }

  async deletePdfLibraryItem(id: string, adminId: string): Promise<void> {
    const row = await this.getPdfLibraryItemOrThrow(id);
    await this.db.delete(pdfLibraryItems).where(eq(pdfLibraryItems.id, id));
    await this.storage.deleteObject(row.storageKey);
    await this.recordAudit(adminId, "pdf_library.deleted", "pdf_library_item", id, { title: row.title });
  }
}
