import type { BloodGroup, EligibilityResult } from "./domain/blood";

export type SessionUser = { id: string; name: string; email: string; phone: string | null; role: "user" | "admin"; emailVerified: boolean; phoneVerified: boolean; createdAt: string };
export type DonorProfileDto = { userId: string; bloodGroup: BloodGroup; gender: "male" | "female"; dateOfBirth: string; weightKg: number; city: string; pinCode: string; lastDonationDate: string | null; available: boolean; eligibility: EligibilityResult };
export type RequestDto = { id: string; bloodGroup: BloodGroup; unitsNeeded: number; acceptedUnits: number; hospitalName: string; hospitalAddress: string; city: string; pinCode: string; urgency: "critical" | "urgent" | "standard"; notes: string | null; status: "open" | "fulfilled" | "closed" | "expired"; neededBy: string; expiresAt: string; createdAt: string; isOwner: boolean };
export type PublicDonorDto = { id: string; displayName: string; bloodGroup: BloodGroup; gender: "male" | "female"; city: string; pinCode: string };
export type NotificationDto = { id: string; requestId: string | null; kind: string; title: string; body: string; readAt: string | null; createdAt: string };
export type Pagination = { page: number; limit: number; total: number; pages: number };
