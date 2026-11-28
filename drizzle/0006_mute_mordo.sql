CREATE TABLE "demo_views" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"visitor_key" text NOT NULL,
	"viewed_on" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "demo_views_unique_idx" ON "demo_views" USING btree ("slug","visitor_key","viewed_on");--> statement-breakpoint
CREATE INDEX "demo_views_slug_idx" ON "demo_views" USING btree ("slug");