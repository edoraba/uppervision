CREATE TYPE "public"."esito_backup" AS ENUM('riuscito', 'fallito');--> statement-breakpoint
CREATE TABLE "accessi_falliti" (
	"ip_hash" text PRIMARY KEY NOT NULL,
	"tentativi" integer DEFAULT 0 NOT NULL,
	"bloccato_fino_a" timestamp with time zone,
	"aggiornato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"tentativi_falliti" integer DEFAULT 0 NOT NULL,
	"bloccato_fino_a" timestamp with time zone,
	"ultimo_accesso_il" timestamp with time zone,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL,
	"aggiornato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "backup_eseguiti" (
	"id" text PRIMARY KEY NOT NULL,
	"esito" "esito_backup" NOT NULL,
	"chiave" text,
	"byte" integer,
	"righe" integer,
	"archivio" text,
	"messaggio" text,
	"origine" text DEFAULT 'automatico' NOT NULL,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "media" (
	"id" text PRIMARY KEY NOT NULL,
	"chiave" text NOT NULL,
	"nome_originale" text NOT NULL,
	"mime" text NOT NULL,
	"byte" integer NOT NULL,
	"larghezza" integer NOT NULL,
	"altezza" integer NOT NULL,
	"testo_alternativo" text,
	"didascalia" text,
	"fuoco_x" integer DEFAULT 50 NOT NULL,
	"fuoco_y" integer DEFAULT 50 NOT NULL,
	"varianti" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"sha256" text NOT NULL,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "registro" (
	"id" text PRIMARY KEY NOT NULL,
	"azione" text NOT NULL,
	"entita" text NOT NULL,
	"entita_id" text,
	"dettagli" jsonb,
	"ip_hash" text,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessioni" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"token_hash" text NOT NULL,
	"scade_il" timestamp with time zone NOT NULL,
	"ip_hash" text,
	"user_agent" text,
	"creata_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sessioni" ADD CONSTRAINT "sessioni_account_id_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "account_email_unica" ON "account" USING btree (lower("email"));--> statement-breakpoint
CREATE INDEX "backup_eseguiti_data" ON "backup_eseguiti" USING btree ("creato_il");--> statement-breakpoint
CREATE UNIQUE INDEX "media_chiave_unica" ON "media" USING btree ("chiave");--> statement-breakpoint
CREATE UNIQUE INDEX "media_sha256_unico" ON "media" USING btree ("sha256");--> statement-breakpoint
CREATE INDEX "media_data" ON "media" USING btree ("creato_il");--> statement-breakpoint
CREATE INDEX "registro_data" ON "registro" USING btree ("creato_il");--> statement-breakpoint
CREATE INDEX "registro_entita" ON "registro" USING btree ("entita","entita_id");--> statement-breakpoint
CREATE UNIQUE INDEX "sessioni_token_unico" ON "sessioni" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "sessioni_account" ON "sessioni" USING btree ("account_id");