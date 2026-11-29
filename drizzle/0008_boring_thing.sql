CREATE TABLE "profile_handles" (
	"handle" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "profile_handles" ADD CONSTRAINT "profile_handles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "profile_handles_user_idx" ON "profile_handles" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "profile_handles_primary_idx" ON "profile_handles" USING btree ("user_id") WHERE "profile_handles"."is_primary";--> statement-breakpoint
INSERT INTO "profile_handles" ("handle", "user_id", "is_primary")
SELECT "handle", "user_id", true FROM "profiles"
ON CONFLICT ("handle") DO NOTHING;