import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { NewsController } from "./news.controller";
import { AdminAnnouncementsController } from "./admin-announcements.controller";
import { AdminPdfLibraryController } from "./admin-pdf-library.controller";
import { NewsService } from "./news.service";

@Module({
  imports: [AuthModule],
  controllers: [NewsController, AdminAnnouncementsController, AdminPdfLibraryController],
  providers: [NewsService],
})
export class NewsModule {}
