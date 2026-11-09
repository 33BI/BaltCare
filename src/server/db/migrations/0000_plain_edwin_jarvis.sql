CREATE TABLE "city" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"country_code" varchar(2) NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	CONSTRAINT "city_country_slug_unique" UNIQUE("country_code","slug"),
	CONSTRAINT "city_latitude_range" CHECK ("city"."latitude" between -90 and 90),
	CONSTRAINT "city_longitude_range" CHECK ("city"."longitude" between -180 and 180)
);
--> statement-breakpoint
CREATE TABLE "country" (
	"code" varchar(2) PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"time_zone" text NOT NULL,
	CONSTRAINT "country_code_supported" CHECK ("country"."code" in ('LV', 'LT', 'EE'))
);
--> statement-breakpoint
CREATE TABLE "specialty" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"localized_name" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "specialty_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "city" ADD CONSTRAINT "city_country_code_country_code_fk" FOREIGN KEY ("country_code") REFERENCES "public"."country"("code") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "city_country_idx" ON "city" USING btree ("country_code");