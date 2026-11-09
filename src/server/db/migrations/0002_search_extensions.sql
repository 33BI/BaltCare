CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA public;
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.search_normalize(input text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
AS $$ SELECT public.unaccent('public.unaccent'::regdictionary, lower(input)) $$;
--> statement-breakpoint
CREATE INDEX doctor_name_search_idx ON doctor USING gin (public.search_normalize(display_name) public.gin_trgm_ops);
--> statement-breakpoint
CREATE INDEX clinic_name_search_idx ON clinic USING gin (public.search_normalize(display_name) public.gin_trgm_ops);
--> statement-breakpoint
CREATE INDEX city_name_search_idx ON city USING gin (public.search_normalize(name) public.gin_trgm_ops);
