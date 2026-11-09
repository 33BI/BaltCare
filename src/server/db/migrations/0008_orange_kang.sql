CREATE TYPE "public"."clinic_member_role" AS ENUM('admin');--> statement-breakpoint
CREATE TABLE "clinic_member" (
	"clinic_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"role" "clinic_member_role" DEFAULT 'admin' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "clinic_member_clinic_id_user_id_pk" PRIMARY KEY("clinic_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "clinic_member" ADD CONSTRAINT "clinic_member_clinic_id_clinic_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."clinic"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clinic_member" ADD CONSTRAINT "clinic_member_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "clinic_member_user_idx" ON "clinic_member" USING btree ("user_id");