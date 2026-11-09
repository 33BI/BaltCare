CREATE TYPE "public"."consultation_type" AS ENUM('in_person', 'video');--> statement-breakpoint
CREATE TYPE "public"."verification_status" AS ENUM('pending', 'verified', 'rejected');--> statement-breakpoint
CREATE TABLE "clinic" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"legal_name" text NOT NULL,
	"display_name" text NOT NULL,
	"country_code" varchar(2) NOT NULL,
	"city_id" uuid NOT NULL,
	"address" text NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"contact_email" text,
	"contact_phone" text,
	"verification_status" "verification_status" DEFAULT 'pending' NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "clinic_slug_unique" UNIQUE("slug"),
	CONSTRAINT "clinic_latitude_range" CHECK ("clinic"."latitude" between -90 and 90),
	CONSTRAINT "clinic_longitude_range" CHECK ("clinic"."longitude" between -180 and 180)
);
--> statement-breakpoint
CREATE TABLE "doctor_clinic" (
	"doctor_id" uuid NOT NULL,
	"clinic_id" uuid NOT NULL,
	CONSTRAINT "doctor_clinic_doctor_id_clinic_id_pk" PRIMARY KEY("doctor_id","clinic_id")
);
--> statement-breakpoint
CREATE TABLE "doctor_language" (
	"doctor_id" uuid NOT NULL,
	"language_code" varchar(2) NOT NULL,
	CONSTRAINT "doctor_language_doctor_id_language_code_pk" PRIMARY KEY("doctor_id","language_code"),
	CONSTRAINT "doctor_language_supported" CHECK ("doctor_language"."language_code" in ('en', 'lv', 'lt', 'et', 'ru'))
);
--> statement-breakpoint
CREATE TABLE "doctor_specialty" (
	"doctor_id" uuid NOT NULL,
	"specialty_id" uuid NOT NULL,
	CONSTRAINT "doctor_specialty_doctor_id_specialty_id_pk" PRIMARY KEY("doctor_id","specialty_id")
);
--> statement-breakpoint
CREATE TABLE "doctor" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"display_name" text NOT NULL,
	"professional_title" text NOT NULL,
	"biography" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"years_of_experience" integer,
	"verification_status" "verification_status" DEFAULT 'pending' NOT NULL,
	"profile_image" text,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "doctor_slug_unique" UNIQUE("slug"),
	CONSTRAINT "doctor_experience_range" CHECK ("doctor"."years_of_experience" is null or "doctor"."years_of_experience" between 0 and 70)
);
--> statement-breakpoint
CREATE TABLE "service" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clinic_id" uuid NOT NULL,
	"doctor_id" uuid NOT NULL,
	"specialty_id" uuid NOT NULL,
	"name" text NOT NULL,
	"duration_minutes" integer NOT NULL,
	"price_cents" integer NOT NULL,
	"currency" varchar(3) DEFAULT 'EUR' NOT NULL,
	"consultation_type" "consultation_type" NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "service_offering_unique" UNIQUE("clinic_id","doctor_id","specialty_id","consultation_type"),
	CONSTRAINT "service_price_non_negative" CHECK ("service"."price_cents" >= 0),
	CONSTRAINT "service_duration_positive" CHECK ("service"."duration_minutes" > 0),
	CONSTRAINT "service_currency_eur" CHECK ("service"."currency" = 'EUR')
);
--> statement-breakpoint
ALTER TABLE "clinic" ADD CONSTRAINT "clinic_country_code_country_code_fk" FOREIGN KEY ("country_code") REFERENCES "public"."country"("code") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clinic" ADD CONSTRAINT "clinic_city_id_city_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."city"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctor_clinic" ADD CONSTRAINT "doctor_clinic_doctor_id_doctor_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."doctor"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctor_clinic" ADD CONSTRAINT "doctor_clinic_clinic_id_clinic_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."clinic"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctor_language" ADD CONSTRAINT "doctor_language_doctor_id_doctor_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."doctor"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctor_specialty" ADD CONSTRAINT "doctor_specialty_doctor_id_doctor_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."doctor"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctor_specialty" ADD CONSTRAINT "doctor_specialty_specialty_id_specialty_id_fk" FOREIGN KEY ("specialty_id") REFERENCES "public"."specialty"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service" ADD CONSTRAINT "service_clinic_id_clinic_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."clinic"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service" ADD CONSTRAINT "service_doctor_id_doctor_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."doctor"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service" ADD CONSTRAINT "service_specialty_id_specialty_id_fk" FOREIGN KEY ("specialty_id") REFERENCES "public"."specialty"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "clinic_city_idx" ON "clinic" USING btree ("city_id");--> statement-breakpoint
CREATE INDEX "clinic_country_idx" ON "clinic" USING btree ("country_code");--> statement-breakpoint
CREATE INDEX "doctor_clinic_clinic_idx" ON "doctor_clinic" USING btree ("clinic_id");--> statement-breakpoint
CREATE INDEX "doctor_language_code_idx" ON "doctor_language" USING btree ("language_code");--> statement-breakpoint
CREATE INDEX "doctor_specialty_specialty_idx" ON "doctor_specialty" USING btree ("specialty_id");--> statement-breakpoint
CREATE INDEX "doctor_verification_idx" ON "doctor" USING btree ("verification_status");--> statement-breakpoint
CREATE INDEX "service_doctor_idx" ON "service" USING btree ("doctor_id","is_active");--> statement-breakpoint
CREATE INDEX "service_clinic_idx" ON "service" USING btree ("clinic_id");--> statement-breakpoint
CREATE INDEX "service_price_idx" ON "service" USING btree ("price_cents");