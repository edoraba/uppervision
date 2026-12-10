CREATE TYPE "public"."stato_lavoro" AS ENUM('bozza', 'pubblicato', 'archiviato');--> statement-breakpoint
CREATE TABLE "lavori" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"stato" "stato_lavoro" DEFAULT 'bozza' NOT NULL,
	"bozza" jsonb NOT NULL,
	"pubblicato" jsonb,
	"ordine" integer DEFAULT 0 NOT NULL,
	"cornice" integer,
	"pubblicato_il" timestamp with time zone,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL,
	"aggiornato_il" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lavori_cornice_da_1_a_3" CHECK ("lavori"."cornice" is null or "lavori"."cornice" between 1 and 3)
);
--> statement-breakpoint
CREATE TABLE "revisioni" (
	"id" text PRIMARY KEY NOT NULL,
	"entita" text NOT NULL,
	"entita_id" text NOT NULL,
	"dati" jsonb NOT NULL,
	"motivo" text NOT NULL,
	"creata_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "svuotamenti" (
	"url" text PRIMARY KEY NOT NULL,
	"tentativi" integer DEFAULT 0 NOT NULL,
	"ultimo_errore" text,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "usi_media" (
	"media_id" text NOT NULL,
	"entita" text NOT NULL,
	"entita_id" text NOT NULL,
	"ruolo" text NOT NULL,
	CONSTRAINT "usi_media_media_id_entita_entita_id_ruolo_pk" PRIMARY KEY("media_id","entita","entita_id","ruolo")
);
--> statement-breakpoint
ALTER TABLE "usi_media" ADD CONSTRAINT "usi_media_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "lavori_slug_unico" ON "lavori" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "lavori_cornice_unica" ON "lavori" USING btree ("cornice");--> statement-breakpoint
CREATE INDEX "lavori_ordine" ON "lavori" USING btree ("ordine");--> statement-breakpoint
CREATE INDEX "revisioni_entita" ON "revisioni" USING btree ("entita","entita_id","creata_il");--> statement-breakpoint
CREATE INDEX "usi_media_entita" ON "usi_media" USING btree ("entita","entita_id");