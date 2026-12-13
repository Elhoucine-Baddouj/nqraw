import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { memoryStorage } from "multer";
import {
  adminPaginationQuerySchema,
  pdfLibraryItemCreateSchema,
  pdfLibraryItemUpdateSchema,
  FILE_LIMITS,
  type AdminPaginationQuery,
  type PdfLibraryItemCreateInput,
  type PdfLibraryItemUpdateInput,
} from "@bac/shared";
import { AdminAuthGuard } from "../auth/guards/admin-auth.guard";
import { CurrentAdminId } from "../auth/decorators/current-admin.decorator";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { NewsService } from "./news.service";

@Controller("api/v1/admin/pdf-library")
@UseGuards(AdminAuthGuard)
export class AdminPdfLibraryController {
  constructor(private readonly newsService: NewsService) {}

  @Get()
  async list(@Query(new ZodValidationPipe(adminPaginationQuerySchema)) query: AdminPaginationQuery) {
    return this.newsService.listPdfLibrary(query);
  }

  @Post()
  @HttpCode(201)
  @UseInterceptors(FileInterceptor("file", { storage: memoryStorage(), limits: { fileSize: FILE_LIMITS.pdfLibraryItem.maxBytes } }))
  async create(
    @Body(new ZodValidationPipe(pdfLibraryItemCreateSchema)) body: PdfLibraryItemCreateInput,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentAdminId() adminId: string,
  ) {
    if (!file) {
      throw new BadRequestException({ error: { code: "FILE_REQUIRED", message: "A PDF file is required" } });
    }
    return this.newsService.createPdfLibraryItem(body, { originalName: file.originalname, buffer: file.buffer }, adminId);
  }

  @Patch(":id")
  async update(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(pdfLibraryItemUpdateSchema)) body: PdfLibraryItemUpdateInput,
    @CurrentAdminId() adminId: string,
  ) {
    return this.newsService.updatePdfLibraryItem(id, body, adminId);
  }

  @Delete(":id")
  @HttpCode(204)
  async remove(@Param("id") id: string, @CurrentAdminId() adminId: string) {
    await this.newsService.deletePdfLibraryItem(id, adminId);
  }
}
