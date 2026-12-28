import { and, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { donorProfiles, users } from "@/db/schema";
import type { BloodGroup } from "@/lib/domain/blood";
import type { DonorProfileInput } from "@/lib/validation";

export async function profileForUser(userId: string) {
  const [profile] = await db.select().from(donorProfiles).where(eq(donorProfiles.userId, userId)).limit(1);
  return profile || null;
}

export async function saveProfile(userId: string, input: DonorProfileInput) {
  const values = {
    userId,
    ...input,
    lastDonationDate: input.lastDonationDate || null,
    updatedAt: new Date(),
  };
  const [profile] = await db
    .insert(donorProfiles)
    .values(values)
    .onConflictDoUpdate({ target: donorProfiles.userId, set: values })
    .returning();
  return profile;
}

export async function eligibleDonorCandidates(input: {
  groups: BloodGroup[];
  city?: string;
  pinCode?: string;
  excludeUserId?: string;
}) {
  const conditions = [
    inArray(donorProfiles.bloodGroup, input.groups),
    eq(donorProfiles.available, true),
    eq(users.accountStatus, "active"),
    isNull(users.deletedAt),
    isNotNull(users.emailVerifiedAt),
    isNotNull(users.phoneVerifiedAt),
  ];
  if (input.city) conditions.push(sql`lower(${donorProfiles.city}) = lower(${input.city})`);
  if (input.pinCode) conditions.push(sql`${donorProfiles.pinCode} = ${input.pinCode}`);
  if (input.excludeUserId) conditions.push(sql`${users.id} <> ${input.excludeUserId}`);
  // Deliberately no phone/email columns: contact data cannot leak through this query.
  return db
    .select({
      userId: users.id,
      name: users.name,
      bloodGroup: donorProfiles.bloodGroup,
      gender: donorProfiles.gender,
      dateOfBirth: donorProfiles.dateOfBirth,
      weightKg: donorProfiles.weightKg,
      lastDonationDate: donorProfiles.lastDonationDate,
      available: donorProfiles.available,
      city: donorProfiles.city,
      pinCode: donorProfiles.pinCode,
    })
    .from(donorProfiles)
    .innerJoin(users, eq(users.id, donorProfiles.userId))
    .where(and(...conditions));
}
