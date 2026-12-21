import { randomUUID } from "node:crypto";
import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from "@nestjs/common";
import { and, asc, count, desc, eq } from "drizzle-orm";
import { DATABASE_CONNECTION } from "../../database/database.module";
import {
  announcements,
  announcementLikes,
  announcementComments,
  students,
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

export interface AnnouncementWithCounts extends Announcement {
  likeCount: number;
  commentCount: number;
}

export interface AnnouncementWithEngagement extends AnnouncementWithCounts {
  likedByMe: boolean;
}

export interface AnnouncementCommentWithAuthor {
  id: string;
  announcementId: string;
  studentId: string;
  content: string;
  createdAt: Date;
  authorName: string;
}

@Injectable()
export class NewsService {
  constructor(
    @Inject(DATABASE_CONNECTION) private readonly db: Database,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
  ) {}

  /** Agrège les compteurs like/commentaire pour un lot d'annonces en 2 requêtes groupées, jamais une par annonce. */
  private async attachEngagementCounts<T extends { id: string }>(items: T[]): Promise<Array<T & { likeCount: number; commentCount: number }>> {
    if (items.length === 0) {
      return [] as Array<T & { likeCount: number; commentCount: number }>;
    }

    const [likeCounts, commentCounts] = await Promise.all([
      this.db.select({ announcementId: announcementLikes.announcementId, value: count() }).from(announcementLikes).groupBy(announcementLikes.announcementId),
      this.db
        .select({ announcementId: announcementComments.announcementId, value: count() })
        .from(announcementComments)
        .groupBy(announcementComments.announcementId),
    ]);

    const likeCountByAnnouncement = new Map(likeCounts.map((row) => [row.announcementId, row.value]));
    const commentCountByAnnouncement = new Map(commentCounts.map((row) => [row.announcementId, row.value]));

    return items.map((item) => ({
      ...item,
      likeCount: likeCountByAnnouncement.get(item.id) ?? 0,
      commentCount: commentCountByAnnouncement.get(item.id) ?? 0,
    })) as Array<T & { likeCount: number; commentCount: number }>;
  }

  async getFeed(studentId: string): Promise<{ announcements: AnnouncementWithEngagement[]; pdfBooks: PdfLibraryItem[] }> {
    const [feedAnnouncements, pdfBooks, myLikes] = await Promise.all([
      this.db.select().from(announcements).orderBy(desc(announcements.createdAt)),
      this.db.select().from(pdfLibraryItems).orderBy(desc(pdfLibraryItems.createdAt)),
      this.db.select({ announcementId: announcementLikes.announcementId }).from(announcementLikes).where(eq(announcementLikes.studentId, studentId)),
    ]);

    const likedAnnouncementIds = new Set(myLikes.map((row) => row.announcementId));
    const withCounts = await this.attachEngagementCounts(feedAnnouncements);
    const enrichedAnnouncements: AnnouncementWithEngagement[] = withCounts.map((announcement) => ({
      ...announcement,
      likedByMe: likedAnnouncementIds.has(announcement.id),
    }));

    return { announcements: enrichedAnnouncements, pdfBooks };
  }

  // --- Likes & comments (étudiants) -----------------------------------------

  /** Toggle idempotent : un double-clic rapide ne crée pas deux lignes grâce à la contrainte unique. */
  async toggleLike(announcementId: string, studentId: string): Promise<{ liked: boolean; likeCount: number }> {
    await this.getAnnouncementOrThrow(announcementId);

    const [existing] = await this.db
      .select()
      .from(announcementLikes)
      .where(and(eq(announcementLikes.announcementId, announcementId), eq(announcementLikes.studentId, studentId)))
      .limit(1);

    if (existing) {
      await this.db.delete(announcementLikes).where(eq(announcementLikes.id, existing.id));
    } else {
      await this.db.insert(announcementLikes).values({ announcementId, studentId }).onConflictDoNothing();
    }

    const [{ value: likeCount }] = await this.db
      .select({ value: count() })
      .from(announcementLikes)
      .where(eq(announcementLikes.announcementId, announcementId));

    return { liked: !existing, likeCount };
  }

  async listComments(announcementId: string): Promise<AnnouncementCommentWithAuthor[]> {
    await this.getAnnouncementOrThrow(announcementId);
    return this.db
      .select({
        id: announcementComments.id,
        announcementId: announcementComments.announcementId,
        studentId: announcementComments.studentId,
        content: announcementComments.content,
        createdAt: announcementComments.createdAt,
        authorName: students.fullName,
      })
      .from(announcementComments)
      .innerJoin(students, eq(students.id, announcementComments.studentId))
      .where(eq(announcementComments.announcementId, announcementId))
      .orderBy(asc(announcementComments.createdAt));
  }

  async createComment(announcementId: string, studentId: string, content: string): Promise<AnnouncementCommentWithAuthor> {
    await this.getAnnouncementOrThrow(announcementId);

    const [row] = await this.db.insert(announcementComments).values({ announcementId, studentId, content }).returning();
    const [student] = await this.db.select({ fullName: students.fullName }).from(students).where(eq(students.id, studentId)).limit(1);

    return { ...row, authorName: student?.fullName ?? "" };
  }

  async deleteComment(announcementId: string, commentId: string, studentId: string): Promise<void> {
    const [comment] = await this.db.select().from(announcementComments).where(eq(announcementComments.id, commentId)).limit(1);
    if (!comment || comment.announcementId !== announcementId) {
      throw new NotFoundException({ error: { code: "COMMENT_NOT_FOUND", message: "Comment not found" } });
    }
    if (comment.studentId !== studentId) {
      throw new ForbiddenException({ error: { code: "NOT_COMMENT_OWNER", message: "You can only delete your own comments" } });
    }
    await this.db.delete(announcementComments).where(eq(announcementComments.id, commentId));
  }

  /** Modération admin : peut supprimer n'importe quel commentaire, sans contrainte de propriétaire. */
  async deleteCommentAsAdmin(announcementId: string, commentId: string, adminId: string): Promise<void> {
    const [comment] = await this.db.select().from(announcementComments).where(eq(announcementComments.id, commentId)).limit(1);
    if (!comment || comment.announcementId !== announcementId) {
      throw new NotFoundException({ error: { code: "COMMENT_NOT_FOUND", message: "Comment not found" } });
    }
    await this.db.delete(announcementComments).where(eq(announcementComments.id, commentId));
    await this.recordAudit(adminId, "announcement_comment.deleted", "announcement_comment", commentId, { announcementId });
  }

  private async recordAudit(actorAdminId: string, action: string, targetType: string, targetId: string, metadata: Record<string, unknown> = {}) {
    await this.db.insert(auditLog).values({ actorAdminId, action, targetType, targetId, metadata });
  }

  // --- Announcements -------------------------------------------------------

  async listAnnouncements(query: AdminPaginationQuery): Promise<{ items: AnnouncementWithCounts[]; total: number; page: number; pageSize: number }> {
    const [rawItems, [{ value: total }]] = await Promise.all([
      this.db
        .select()
        .from(announcements)
        .orderBy(desc(announcements.createdAt))
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
      this.db.select({ value: count() }).from(announcements),
    ]);
    const items = await this.attachEngagementCounts(rawItems);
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
