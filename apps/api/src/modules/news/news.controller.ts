import { Body, Controller, Delete, Get, HttpCode, Inject, NotFoundException, Param, Post, Res, UseGuards } from "@nestjs/common";
import type { Response } from "express";
import { announcementCommentCreateSchema, type AnnouncementCommentCreateInput } from "@bac/shared";
import { STORAGE_PROVIDER, type StorageProvider } from "@bac/storage";
import { StudentAuthGuard } from "../auth/guards/student-auth.guard";
import { CurrentStudentId } from "../auth/decorators/current-student.decorator";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { NewsService } from "./news.service";

@Controller("api/v1/news")
@UseGuards(StudentAuthGuard)
export class NewsController {
  constructor(
    private readonly newsService: NewsService,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
  ) {}

  @Get()
  async getFeed(@CurrentStudentId() studentId: string) {
    return this.newsService.getFeed(studentId);
  }

  @Post("announcements/:id/like")
  @HttpCode(200)
  async toggleLike(@Param("id") id: string, @CurrentStudentId() studentId: string) {
    return this.newsService.toggleLike(id, studentId);
  }

  @Get("announcements/:id/comments")
  async listComments(@Param("id") id: string) {
    return this.newsService.listComments(id);
  }

  @Post("announcements/:id/comments")
  @HttpCode(201)
  async createComment(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(announcementCommentCreateSchema)) body: AnnouncementCommentCreateInput,
    @CurrentStudentId() studentId: string,
  ) {
    return this.newsService.createComment(id, studentId, body.content);
  }

  @Delete("announcements/:id/comments/:commentId")
  @HttpCode(204)
  async deleteComment(@Param("id") id: string, @Param("commentId") commentId: string, @CurrentStudentId() studentId: string) {
    await this.newsService.deleteComment(id, commentId, studentId);
  }

  @Get("announcements/:id/image")
  async getAnnouncementImage(@Param("id") id: string, @Res() res: Response) {
    const announcement = await this.newsService.getAnnouncementOrThrow(id);
    if (!announcement.imageStorageKey) {
      throw new NotFoundException({ error: { code: "IMAGE_NOT_FOUND", message: "This announcement has no image" } });
    }
    const stream = await this.storage.getObjectStream(announcement.imageStorageKey);
    res.setHeader("Cache-Control", "private, max-age=3600");
    stream.pipe(res);
  }

  @Get("books/:id/file")
  async getBookFile(@Param("id") id: string, @Res() res: Response) {
    const book = await this.newsService.getPdfLibraryItemOrThrow(id);
    const stream = await this.storage.getObjectStream(book.storageKey);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Length", String(book.sizeBytes));
    res.setHeader("Content-Disposition", `inline; filename="${book.title.replace(/["\\\r\n]/g, "_")}.pdf"`);
    res.setHeader("Cache-Control", "private, max-age=3600");
    stream.pipe(res);
  }
}
