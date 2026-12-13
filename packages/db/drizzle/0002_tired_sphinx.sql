CREATE TYPE "public"."program_version_status" AS ENUM('staging', 'validating', 'published', 'failed');--> statement-breakpoint
CREATE TYPE "public"."subject" AS ENUM('math', 'physics', 'svt', 'english', 'philosophy');--> statement-breakpoint
CREATE TABLE "program_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"filiere" "filiere" NOT NULL,
	"version_number" integer NOT NULL,
	"status" "program_version_status" DEFAULT 'staging' NOT NULL,
	"zip_original_filename" varchar(255) NOT NULL,
	"file_count" integer DEFAULT 0 NOT NULL,
	"total_size_bytes" bigint DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT false NOT NULL,
	"published_by_admin_id" uuid,
	"published_at" timestamp with time zone,
	"failure_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "program_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"program_version_id" uuid NOT NULL,
	"subject" "subject" NOT NULL,
	"relative_path" text NOT NULL,
	"folder_category" varchar(64),
	"storage_key" text NOT NULL,
	"mime_type" varchar(128) NOT NULL,
	"size_bytes" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "program_files_storage_key_unique" UNIQUE("storage_key")
);
--> statement-breakpoint
ALTER TABLE "program_versions" ADD CONSTRAINT "program_versions_published_by_admin_id_admins_id_fk" FOREIGN KEY ("published_by_admin_id") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_files" ADD CONSTRAINT "program_files_program_version_id_program_versions_id_fk" FOREIGN KEY ("program_version_id") REFERENCES "public"."program_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_program_versions_active_per_filiere" ON "program_versions" USING btree ("filiere") WHERE "program_versions"."is_active" = true;--> statement-breakpoint
CREATE INDEX "idx_program_files_version_subject" ON "program_files" USING btree ("program_version_id","subject");