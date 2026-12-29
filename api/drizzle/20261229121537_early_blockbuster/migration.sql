CREATE TABLE "customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"phone" text NOT NULL UNIQUE,
	"email" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "customers_email_check" CHECK ("email" = lower("email")),
	CONSTRAINT "customers_phone_check" CHECK ("phone" ~ '^\+[1-9][0-9]{7,14}$')
);
--> statement-breakpoint
CREATE TABLE "enquiries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"customer_id" uuid NOT NULL,
	"assigned_to" uuid,
	"status" text DEFAULT 'new' NOT NULL,
	"source" text NOT NULL,
	"from_city" text,
	"destination" text,
	"start_date" date,
	"nights" integer,
	"adults" integer DEFAULT 1 NOT NULL,
	"children_ages" integer[] DEFAULT '{}'::integer[] NOT NULL,
	"hotel_stars" integer,
	"budget" integer,
	"note" text,
	"next_follow_up_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "enquiries_status_check" CHECK ("status" IN ('new', 'contacted', 'quoted', 'won', 'lost')),
	CONSTRAINT "enquiries_source_check" CHECK ("source" IN ('meta_ad', 'website', 'whatsapp', 'referral', 'other')),
	CONSTRAINT "enquiries_nights_check" CHECK ("nights" > 0),
	CONSTRAINT "enquiries_adults_check" CHECK ("adults" > 0),
	CONSTRAINT "enquiries_children_ages_check" CHECK (0 <= ALL("children_ages") AND 17 >= ALL("children_ages")),
	CONSTRAINT "enquiries_hotel_stars_check" CHECK ("hotel_stars" BETWEEN 1 AND 5),
	CONSTRAINT "enquiries_budget_check" CHECK ("budget" > 0)
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"token_hash" text PRIMARY KEY,
	"user_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"email" text NOT NULL UNIQUE,
	"phone" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" text DEFAULT 'sales' NOT NULL,
	"avatar_url" text,
	"address" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_check" CHECK ("email" = lower("email")),
	CONSTRAINT "users_phone_check" CHECK ("phone" ~ '^\+[1-9][0-9]{7,14}$'),
	CONSTRAINT "users_role_check" CHECK ("role" IN ('admin', 'sales'))
);
--> statement-breakpoint
CREATE INDEX "enquiries_customer_id_idx" ON "enquiries" ("customer_id");--> statement-breakpoint
CREATE INDEX "enquiries_assigned_to_status_idx" ON "enquiries" ("assigned_to","status");--> statement-breakpoint
CREATE INDEX "sessions_user_id_idx" ON "sessions" ("user_id");--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_customer_id_customers_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id");--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_assigned_to_users_id_fkey" FOREIGN KEY ("assigned_to") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;