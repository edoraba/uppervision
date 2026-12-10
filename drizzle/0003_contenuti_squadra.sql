CREATE TABLE "contenuti" (
	"chiave" text PRIMARY KEY NOT NULL,
	"bozza" jsonb NOT NULL,
	"pubblicato" jsonb,
	"pubblicato_il" timestamp with time zone,
	"aggiornato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "persone" (
	"id" text PRIMARY KEY NOT NULL,
	"dati" jsonb NOT NULL,
	"visibile" boolean DEFAULT true NOT NULL,
	"ordine" integer DEFAULT 0 NOT NULL,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL,
	"aggiornato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "persone_ordine" ON "persone" USING btree ("ordine");