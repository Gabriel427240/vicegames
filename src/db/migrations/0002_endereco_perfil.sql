ALTER TABLE "profiles" ADD COLUMN "birth_date" date;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "cep" varchar(8);--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "street" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "number" varchar(20);--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "complement" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "district" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "city" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "state" varchar(2);--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_cep_digits" CHECK ("profiles"."cep" is null or "profiles"."cep" ~ '^[0-9]{8}$');--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_state_uf" CHECK ("profiles"."state" is null or "profiles"."state" ~ '^[A-Z]{2}$');