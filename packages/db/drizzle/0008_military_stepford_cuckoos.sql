ALTER TABLE "students" ADD COLUMN "email_verification_code" varchar(6);--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "email_verification_code_expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "email_verification_attempts" integer DEFAULT 0 NOT NULL;