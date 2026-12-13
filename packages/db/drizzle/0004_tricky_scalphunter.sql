CREATE TABLE "student_space_folders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"parent_folder_id" uuid,
	"name" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "student_space_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" uuid NOT NULL,
	"folder_id" uuid,
	"filename" varchar(255) NOT NULL,
	"storage_key" text NOT NULL,
	"mime_type" varchar(128) NOT NULL,
	"size_bytes" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "student_space_files_storage_key_unique" UNIQUE("storage_key")
);
--> statement-breakpoint
ALTER TABLE "student_space_folders" ADD CONSTRAINT "student_space_folders_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_space_folders" ADD CONSTRAINT "student_space_folders_parent_folder_id_student_space_folders_id_fk" FOREIGN KEY ("parent_folder_id") REFERENCES "public"."student_space_folders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_space_files" ADD CONSTRAINT "student_space_files_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_space_files" ADD CONSTRAINT "student_space_files_folder_id_student_space_folders_id_fk" FOREIGN KEY ("folder_id") REFERENCES "public"."student_space_folders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_ssf_student_parent" ON "student_space_folders" USING btree ("student_id","parent_folder_id");--> statement-breakpoint
CREATE INDEX "idx_ssfile_student_folder" ON "student_space_files" USING btree ("student_id","folder_id");