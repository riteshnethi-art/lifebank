import { and, eq, isNull, count } from "drizzle-orm";
import { db } from "@/db";
import { donorProfiles, notifications } from "@/db/schema";
import { apiRoute, json } from "@/lib/http";
import { currentUser, publicUser } from "@/server/auth";
import { calculateEligibility } from "@/lib/domain/blood";

export const GET = apiRoute(async (request) => {
  const user = await currentUser(request);
  if (!user) return json({ user: null, donorProfile: null, unreadNotifications: 0 });
  const [profile] = await db.select().from(donorProfiles).where(eq(donorProfiles.userId, user.id)).limit(1);
  const [unread] = await db.select({ value: count() }).from(notifications).where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));
  return json({
    user: publicUser(user),
    donorProfile: profile ? { ...profile, eligibility: calculateEligibility(profile) } : null,
    unreadNotifications: unread.value,
  });
});
