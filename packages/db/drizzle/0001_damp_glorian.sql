CREATE TYPE "public"."student_auth_provider" AS ENUM('local', 'google');--> statement-breakpoint
ALTER TABLE "students" ALTER COLUMN "password_hash" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "auth_provider" "student_auth_provider" DEFAULT 'local' NOT NULL;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "google_sub" varchar(255);--> statement-breakpoint
ALTER TABLE "students" ADD CONSTRAINT "students_google_sub_unique" UNIQUE("google_sub");