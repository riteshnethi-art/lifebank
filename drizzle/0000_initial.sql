CREATE TYPE "public"."account_status" AS ENUM('active', 'blocked');--> statement-breakpoint
CREATE TYPE "public"."blood_group" AS ENUM('O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+');--> statement-breakpoint
CREATE TYPE "public"."donor_gender" AS ENUM('male', 'female');--> statement-breakpoint
CREATE TYPE "public"."report_status" AS ENUM('pending', 'resolved', 'dismissed');--> statement-breakpoint
CREATE TYPE "public"."request_status" AS ENUM('open', 'fulfilled', 'closed', 'expired');--> statement-breakpoint
CREATE TYPE "public"."response_status" AS ENUM('accepted', 'declined');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('user', 'admin');--> statement-breakpoint
CREATE TYPE "public"."token_purpose" AS ENUM('email', 'phone', 'password_reset');--> statement-breakpoint
CREATE TYPE "public"."request_urgency" AS ENUM('critical', 'urgent', 'standard');--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" uuid,
	"action" varchar(100) NOT NULL,
	"entity_type" varchar(50) NOT NULL,
	"entity_id" uuid,
	"detail" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "donor_profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"blood_group" "blood_group" NOT NULL,
	"gender" "donor_gender" NOT NULL,
	"date_of_birth" date NOT NULL,
	"weight_kg" double precision NOT NULL,
	"city" varchar(100) NOT NULL,
	"pin_code" varchar(6) NOT NULL,
	"last_donation_date" date,
	"available" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "donor_weight_range" CHECK ("donor_profiles"."weight_kg" >= 20 and "donor_profiles"."weight_kg" <= 300),
	CONSTRAINT "donor_pin_format" CHECK ("donor_profiles"."pin_code" ~ '^[0-9]{6}$')
);
--> statement-breakpoint
CREATE TABLE "emergency_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"requester_id" uuid,
	"blood_group" "blood_group" NOT NULL,
	"units_needed" integer NOT NULL,
	"accepted_units" integer DEFAULT 0 NOT NULL,
	"hospital_name" varchar(180) NOT NULL,
	"hospital_address" varchar(400) NOT NULL,
	"city" varchar(100) NOT NULL,
	"pin_code" varchar(6) NOT NULL,
	"urgency" "request_urgency" NOT NULL,
	"notes" varchar(1000),
	"status" "request_status" DEFAULT 'open' NOT NULL,
	"needed_by" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "request_units_positive" CHECK ("emergency_requests"."units_needed" between 1 and 20),
	CONSTRAINT "request_accepted_units_valid" CHECK ("emergency_requests"."accepted_units" >= 0 and "emergency_requests"."accepted_units" <= "emergency_requests"."units_needed"),
	CONSTRAINT "request_pin_format" CHECK ("emergency_requests"."pin_code" ~ '^[0-9]{6}$')
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"request_id" uuid,
	"kind" varchar(40) NOT NULL,
	"title" varchar(180) NOT NULL,
	"body" varchar(700) NOT NULL,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"key" varchar(300) NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"count" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "rate_limits_key_window_start_pk" PRIMARY KEY("key","window_start")
);
--> statement-breakpoint
CREATE TABLE "request_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_id" uuid NOT NULL,
	"reporter_id" uuid,
	"reason" varchar(160) NOT NULL,
	"details" varchar(1000),
	"status" "report_status" DEFAULT 'pending' NOT NULL,
	"reviewed_by" uuid,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "request_responses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_id" uuid NOT NULL,
	"donor_id" uuid NOT NULL,
	"status" "response_status" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(120) NOT NULL,
	"email" varchar(255) NOT NULL,
	"phone" varchar(20),
	"password_hash" text NOT NULL,
	"role" "user_role" DEFAULT 'user' NOT NULL,
	"account_status" "account_status" DEFAULT 'active' NOT NULL,
	"email_verified_at" timestamp with time zone,
	"phone_verified_at" timestamp with time zone,
	"token_version" integer DEFAULT 0 NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "verification_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"purpose" "token_purpose" NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "donor_profiles" ADD CONSTRAINT "donor_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "emergency_requests" ADD CONSTRAINT "emergency_requests_requester_id_users_id_fk" FOREIGN KEY ("requester_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_request_id_emergency_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."emergency_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "request_reports" ADD CONSTRAINT "request_reports_request_id_emergency_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."emergency_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "request_reports" ADD CONSTRAINT "request_reports_reporter_id_users_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "request_reports" ADD CONSTRAINT "request_reports_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "request_responses" ADD CONSTRAINT "request_responses_request_id_emergency_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."emergency_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "request_responses" ADD CONSTRAINT "request_responses_donor_id_users_id_fk" FOREIGN KEY ("donor_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_tokens" ADD CONSTRAINT "verification_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "donor_search_idx" ON "donor_profiles" USING btree ("blood_group","city","available");--> statement-breakpoint
CREATE INDEX "donor_pin_idx" ON "donor_profiles" USING btree ("pin_code","blood_group");--> statement-breakpoint
CREATE INDEX "requests_public_idx" ON "emergency_requests" USING btree ("status","city","blood_group");--> statement-breakpoint
CREATE INDEX "requests_requester_idx" ON "emergency_requests" USING btree ("requester_id","created_at");--> statement-breakpoint
CREATE INDEX "requests_expiry_idx" ON "emergency_requests" USING btree ("status","expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "notification_match_unique" ON "notifications" USING btree ("user_id","request_id","kind");--> statement-breakpoint
CREATE INDEX "notification_user_idx" ON "notifications" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "report_request_reporter_unique" ON "request_reports" USING btree ("request_id","reporter_id");--> statement-breakpoint
CREATE INDEX "report_status_idx" ON "request_reports" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "response_request_donor_unique" ON "request_responses" USING btree ("request_id","donor_id");--> statement-breakpoint
CREATE INDEX "response_donor_idx" ON "request_responses" USING btree ("donor_id","created_at");--> statement-breakpoint
CREATE INDEX "response_request_status_idx" ON "request_responses" USING btree ("request_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_unique" ON "users" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "users_phone_unique" ON "users" USING btree ("phone");--> statement-breakpoint
CREATE INDEX "users_status_created_idx" ON "users" USING btree ("account_status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "verification_token_hash_unique" ON "verification_tokens" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "verification_user_purpose_idx" ON "verification_tokens" USING btree ("user_id","purpose","created_at");