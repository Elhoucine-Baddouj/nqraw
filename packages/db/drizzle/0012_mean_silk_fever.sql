CREATE TABLE "code_program_redemptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code_program_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"first_redeemed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_redeemed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_code_program_redemptions_code_student" UNIQUE("code_program_id","student_id")
);
--> statement-breakpoint
ALTER TABLE "code_program_redemptions" ADD CONSTRAINT "code_program_redemptions_code_program_id_code_programs_id_fk" FOREIGN KEY ("code_program_id") REFERENCES "public"."code_programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "code_program_redemptions" ADD CONSTRAINT "code_program_redemptions_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_code_program_redemptions_code" ON "code_program_redemptions" USING btree ("code_program_id");