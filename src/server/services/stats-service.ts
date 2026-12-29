import { count, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { donorProfiles, emergencyRequests, requestResponses, users } from "@/db/schema";
import { calculateEligibility } from "@/lib/domain/blood";
import { expireDueRequests } from "@/server/repositories/request-repository";

/** Public, non-sensitive network counters shared by the homepage (SSR) and /api/public/stats. */
export async function getPublicStats() {
  await expireDueRequests();
  const [registered] = await db.select({ value: count() }).from(donorProfiles).innerJoin(users, eq(users.id, donorProfiles.userId)).where(eq(users.accountStatus, "active"));
  const [open] = await db.select({ value: count() }).from(emergencyRequests).where(eq(emergencyRequests.status, "open"));
  const [accepted] = await db.select({ value: count() }).from(requestResponses).where(eq(requestResponses.status, "accepted"));
  const profiles = await db.select().from(donorProfiles).where(eq(donorProfiles.available, true));
  const available = profiles.filter((profile) => calculateEligibility(profile).eligible).length;
  const byGroup = await db.select({ bloodGroup: donorProfiles.bloodGroup, value: count() }).from(donorProfiles).groupBy(donorProfiles.bloodGroup);
  const recent = await db.select({ id: emergencyRequests.id, bloodGroup: emergencyRequests.bloodGroup, unitsNeeded: emergencyRequests.unitsNeeded, acceptedUnits: emergencyRequests.acceptedUnits, hospitalName: emergencyRequests.hospitalName, city: emergencyRequests.city, urgency: emergencyRequests.urgency, createdAt: emergencyRequests.createdAt }).from(emergencyRequests).where(eq(emergencyRequests.status, "open")).orderBy(sql`${emergencyRequests.createdAt} desc`).limit(4);
  return {
    registeredDonors: registered.value,
    eligibleAvailableDonors: available,
    openRequests: open.value,
    acceptedPledges: accepted.value,
    byGroup,
    recentRequests: recent.map((request) => ({ ...request, createdAt: request.createdAt instanceof Date ? request.createdAt.toISOString() : request.createdAt })),
  };
}
