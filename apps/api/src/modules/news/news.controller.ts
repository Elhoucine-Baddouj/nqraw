import { Controller, Get, Inject, NotFoundException, Param, Res, UseGuards } from "@nestjs/common";
import type { Response } from "express";
import { STORAGE_PROVIDER, type StorageProvider } from "@bac/storage";
import { StudentAuthGuard } from "../auth/guards/student-auth.guard";
import { NewsService } from "./news.service";

@Controller("api/v1/news")
@UseGuards(StudentAuthGuard)
export class NewsController {
  constructor(
    private readonly newsService: NewsService,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
  ) {}

  @Get()
  async getFeed() {
    return this.newsService.getFeed();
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
