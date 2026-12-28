import { z } from "zod";
import { BLOOD_GROUPS } from "./domain/blood";

const clean = (value: string) => value.trim().replace(/[\u0000-\u001F\u007F]/g, "");
const text = (max: number) => z.string().trim().min(1).max(max).transform(clean);
export const bloodGroupSchema = z.enum(BLOOD_GROUPS);
export const pinSchema = z.string().regex(/^\d{6}$/, "PIN code must contain exactly 6 digits.");
export const phoneSchema = z.string().regex(/^\+?[1-9]\d{7,14}$/, "Use an international phone number, for example +919876543210.");
export const passwordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters.")
  .max(128)
  .regex(/[a-z]/, "Add a lowercase letter.")
  .regex(/[A-Z]/, "Add an uppercase letter.")
  .regex(/[0-9]/, "Add a number.");

export const registerSchema = z.object({
  name: text(120),
  email: z.string().trim().toLowerCase().email().max(255),
  phone: phoneSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(128),
});

export const donorProfileSchema = z.object({
  bloodGroup: bloodGroupSchema,
  gender: z.enum(["male", "female"]),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weightKg: z.coerce.number().min(20).max(300),
  city: text(100),
  pinCode: pinSchema,
  lastDonationDate: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal(""), z.null()]).optional(),
  available: z.boolean(),
});

export const requestSchema = z.object({
  bloodGroup: bloodGroupSchema,
  unitsNeeded: z.coerce.number().int().min(1).max(20),
  hospitalName: text(180),
  hospitalAddress: text(400),
  city: text(100),
  pinCode: pinSchema,
  urgency: z.enum(["critical", "urgent", "standard"]),
  notes: z.string().trim().max(1000).optional().default(""),
});

export const donorSearchSchema = z.object({
  bloodGroup: bloodGroupSchema,
  city: z.string().trim().max(100).optional().default(""),
  pinCode: z.union([pinSchema, z.literal("")]).optional().default(""),
  compatible: z.enum(["true", "false"]).optional().default("true").transform((value) => value === "true"),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(24).optional().default(8),
});

export const reportSchema = z.object({
  reason: z.enum(["fake_hospital", "duplicate_spam", "harassment", "already_resolved", "other"]),
  details: z.string().trim().max(1000).optional().default(""),
});

export const adminActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("block_user"), userId: z.string().uuid(), reason: text(500) }),
  z.object({ action: z.literal("unblock_user"), userId: z.string().uuid() }),
  z.object({ action: z.literal("resolve_report"), reportId: z.string().uuid(), closeRequest: z.boolean().default(false) }),
  z.object({ action: z.literal("dismiss_report"), reportId: z.string().uuid() }),
]);

export type RegisterInput = z.infer<typeof registerSchema>;
export type DonorProfileInput = z.infer<typeof donorProfileSchema>;
export type EmergencyRequestInput = z.infer<typeof requestSchema>;
