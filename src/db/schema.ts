import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const bloodGroupEnum = pgEnum("blood_group", ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"]);
export const genderEnum = pgEnum("donor_gender", ["male", "female"]);
export const roleEnum = pgEnum("user_role", ["user", "admin"]);
export const accountStatusEnum = pgEnum("account_status", ["active", "blocked"]);
export const urgencyEnum = pgEnum("request_urgency", ["critical", "urgent", "standard"]);
export const requestStatusEnum = pgEnum("request_status", ["open", "fulfilled", "closed", "expired"]);
export const responseStatusEnum = pgEnum("response_status", ["accepted", "declined"]);
export const tokenPurposeEnum = pgEnum("token_purpose", ["email", "phone", "password_reset"]);
export const reportStatusEnum = pgEnum("report_status", ["pending", "resolved", "dismissed"]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    phone: varchar("phone", { length: 20 }),
    passwordHash: text("password_hash").notNull(),
    role: roleEnum("role").default("user").notNull(),
    accountStatus: accountStatusEnum("account_status").default("active").notNull(),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    phoneVerifiedAt: timestamp("phone_verified_at", { withTimezone: true }),
    tokenVersion: integer("token_version").default(0).notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("users_email_unique").on(table.email),
    uniqueIndex("users_phone_unique").on(table.phone),
    index("users_status_created_idx").on(table.accountStatus, table.createdAt),
  ],
);

export const donorProfiles = pgTable(
  "donor_profiles",
  {
    userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
    bloodGroup: bloodGroupEnum("blood_group").notNull(),
    gender: genderEnum("gender").notNull(),
    dateOfBirth: date("date_of_birth").notNull(),
    weightKg: doublePrecision("weight_kg").notNull(),
    city: varchar("city", { length: 100 }).notNull(),
    pinCode: varchar("pin_code", { length: 6 }).notNull(),
    lastDonationDate: date("last_donation_date"),
    available: boolean("available").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("donor_search_idx").on(table.bloodGroup, table.city, table.available),
    index("donor_pin_idx").on(table.pinCode, table.bloodGroup),
    check("donor_weight_range", sql`${table.weightKg} >= 20 and ${table.weightKg} <= 300`),
    check("donor_pin_format", sql`${table.pinCode} ~ '^[0-9]{6}$'`),
  ],
);

export const emergencyRequests = pgTable(
  "emergency_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    requesterId: uuid("requester_id").references(() => users.id, { onDelete: "set null" }),
    bloodGroup: bloodGroupEnum("blood_group").notNull(),
    unitsNeeded: integer("units_needed").notNull(),
    acceptedUnits: integer("accepted_units").default(0).notNull(),
    hospitalName: varchar("hospital_name", { length: 180 }).notNull(),
    hospitalAddress: varchar("hospital_address", { length: 400 }).notNull(),
    city: varchar("city", { length: 100 }).notNull(),
    pinCode: varchar("pin_code", { length: 6 }).notNull(),
    urgency: urgencyEnum("urgency").notNull(),
    notes: varchar("notes", { length: 1000 }),
    status: requestStatusEnum("status").default("open").notNull(),
    neededBy: timestamp("needed_by", { withTimezone: true }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("requests_public_idx").on(table.status, table.city, table.bloodGroup),
    index("requests_requester_idx").on(table.requesterId, table.createdAt),
    index("requests_expiry_idx").on(table.status, table.expiresAt),
    check("request_units_positive", sql`${table.unitsNeeded} between 1 and 20`),
    check("request_accepted_units_valid", sql`${table.acceptedUnits} >= 0 and ${table.acceptedUnits} <= ${table.unitsNeeded}`),
    check("request_pin_format", sql`${table.pinCode} ~ '^[0-9]{6}$'`),
  ],
);

export const requestResponses = pgTable(
  "request_responses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    requestId: uuid("request_id").notNull().references(() => emergencyRequests.id, { onDelete: "cascade" }),
    donorId: uuid("donor_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    status: responseStatusEnum("status").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("response_request_donor_unique").on(table.requestId, table.donorId),
    index("response_donor_idx").on(table.donorId, table.createdAt),
    index("response_request_status_idx").on(table.requestId, table.status),
  ],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    requestId: uuid("request_id").references(() => emergencyRequests.id, { onDelete: "cascade" }),
    kind: varchar("kind", { length: 80 }).notNull(),
    title: varchar("title", { length: 180 }).notNull(),
    body: varchar("body", { length: 700 }).notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("notification_match_unique").on(table.userId, table.requestId, table.kind),
    index("notification_user_idx").on(table.userId, table.createdAt),
  ],
);

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    purpose: tokenPurposeEnum("purpose").notNull(),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("verification_token_hash_unique").on(table.tokenHash),
    index("verification_user_purpose_idx").on(table.userId, table.purpose, table.createdAt),
  ],
);

export const requestReports = pgTable(
  "request_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    requestId: uuid("request_id").notNull().references(() => emergencyRequests.id, { onDelete: "cascade" }),
    reporterId: uuid("reporter_id").references(() => users.id, { onDelete: "set null" }),
    reason: varchar("reason", { length: 160 }).notNull(),
    details: varchar("details", { length: 1000 }),
    status: reportStatusEnum("status").default("pending").notNull(),
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("report_request_reporter_unique").on(table.requestId, table.reporterId),
    index("report_status_idx").on(table.status, table.createdAt),
  ],
);

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
  action: varchar("action", { length: 100 }).notNull(),
  entityType: varchar("entity_type", { length: 50 }).notNull(),
  entityId: uuid("entity_id"),
  detail: text("detail"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const rateLimits = pgTable(
  "rate_limits",
  {
    key: varchar("key", { length: 300 }).notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").default(1).notNull(),
  },
  (table) => [primaryKey({ columns: [table.key, table.windowStart] })],
);

export const usersRelations = relations(users, ({ one, many }) => ({
  donorProfile: one(donorProfiles, { fields: [users.id], references: [donorProfiles.userId] }),
  responses: many(requestResponses),
  notifications: many(notifications),
}));

export const requestsRelations = relations(emergencyRequests, ({ many }) => ({
  responses: many(requestResponses),
  reports: many(requestReports),
}));

export type User = typeof users.$inferSelect;
export type DonorProfile = typeof donorProfiles.$inferSelect;
export type EmergencyRequest = typeof emergencyRequests.$inferSelect;
export type RequestResponse = typeof requestResponses.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
