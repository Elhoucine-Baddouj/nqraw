import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import {
  adminPaginationQuerySchema,
  announcementCreateSchema,
  announcementUpdateSchema,
  FILE_LIMITS,
  type AdminPaginationQuery,
  type AnnouncementCreateInput,
  type AnnouncementUpdateInput,
} from "@bac/shared";
import { AdminAuthGuard } from "../auth/guards/admin-auth.guard";
import { CurrentAdminId } from "../auth/decorators/current-admin.decorator";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { NewsService } from "./news.service";

@Controller("api/v1/admin/announcements")
@UseGuards(AdminAuthGuard)
export class AdminAnnouncementsController {
  constructor(private readonly newsService: NewsService) {}

  @Get()
  async list(@Query(new ZodValidationPipe(adminPaginationQuerySchema)) query: AdminPaginationQuery) {
    return this.newsService.listAnnouncements(query);
  }

  @Get(":id/comments")
  async listComments(@Param("id") id: string) {
    return this.newsService.listComments(id);
  }

  @Delete(":id/comments/:commentId")
  @HttpCode(204)
  async removeComment(@Param("id") id: string, @Param("commentId") commentId: string, @CurrentAdminId() adminId: string) {
    await this.newsService.deleteCommentAsAdmin(id, commentId, adminId);
  }

  @Post()
  @HttpCode(201)
  @UseInterceptors(FileInterceptor("image", { storage: memoryStorage(), limits: { fileSize: FILE_LIMITS.announcementImage.maxBytes } }))
  async create(
    @Body(new ZodValidationPipe(announcementCreateSchema)) body: AnnouncementCreateInput,
    @UploadedFile() image: Express.Multer.File | undefined,
    @CurrentAdminId() adminId: string,
  ) {
    return this.newsService.createAnnouncement(
      body,
      image ? { originalName: image.originalname, buffer: image.buffer } : undefined,
      adminId,
    );
  }

  @Patch(":id")
  async update(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(announcementUpdateSchema)) body: AnnouncementUpdateInput,
    @CurrentAdminId() adminId: string,
  ) {
    return this.newsService.updateAnnouncement(id, body, adminId);
  }

  @Delete(":id")
  @HttpCode(204)
  async remove(@Param("id") id: string, @CurrentAdminId() adminId: string) {
    await this.newsService.deleteAnnouncement(id, adminId);
  }
}
