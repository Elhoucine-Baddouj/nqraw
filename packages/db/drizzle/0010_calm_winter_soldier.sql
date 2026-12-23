CREATE TABLE "code_programs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" varchar(32) NOT NULL,
	"label" varchar(150) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "code_programs_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "code_program_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code_program_id" uuid NOT NULL,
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
CREATE TABLE "code_program_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code_program_version_id" uuid NOT NULL,
	"subject" "subject" NOT NULL,
	"relative_path" text NOT NULL,
	"folder_category" varchar(64),
	"storage_key" text NOT NULL,
	"mime_type" varchar(128) NOT NULL,
	"size_bytes" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "code_program_files_storage_key_unique" UNIQUE("storage_key")
);
--> statement-breakpoint
ALTER TABLE "code_program_versions" ADD CONSTRAINT "code_program_versions_code_program_id_code_programs_id_fk" FOREIGN KEY ("code_program_id") REFERENCES "public"."code_programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "code_program_versions" ADD CONSTRAINT "code_program_versions_published_by_admin_id_admins_id_fk" FOREIGN KEY ("published_by_admin_id") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "code_program_files" ADD CONSTRAINT "code_program_files_code_program_version_id_code_program_versions_id_fk" FOREIGN KEY ("code_program_version_id") REFERENCES "public"."code_program_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_code_program_versions_active_per_code_program" ON "code_program_versions" USING btree ("code_program_id") WHERE "code_program_versions"."is_active" = true;--> statement-breakpoint
CREATE INDEX "idx_code_program_versions_code_program_version" ON "code_program_versions" USING btree ("code_program_id","version_number" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "idx_code_program_files_version_subject" ON "code_program_files" USING btree ("code_program_version_id","subject");