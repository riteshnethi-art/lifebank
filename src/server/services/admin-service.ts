import { and, count, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, donorProfiles, emergencyRequests, requestReports, users, type User } from "@/db/schema";
import { ApiError } from "@/lib/http";
import { calculateEligibility } from "@/lib/domain/blood";
import { expireDueRequests } from "@/server/repositories/request-repository";

export async function adminStats() {
  await expireDueRequests();
  const [userCounts] = await db.select({ total: count(), blocked: sql<number>`count(*) filter (where ${users.accountStatus} = 'blocked')::int` }).from(users);
  const statusRows = await db.select({ status: emergencyRequests.status, value: count() }).from(emergencyRequests).groupBy(emergencyRequests.status);
  const urgencyRows = await db.select({ urgency: emergencyRequests.urgency, value: count() }).from(emergencyRequests).groupBy(emergencyRequests.urgency);
  const profiles = await db.select({ bloodGroup: donorProfiles.bloodGroup, city: donorProfiles.city, dateOfBirth: donorProfiles.dateOfBirth, gender: donorProfiles.gender, weightKg: donorProfiles.weightKg, lastDonationDate: donorProfiles.lastDonationDate, available: donorProfiles.available }).from(donorProfiles);
  const groupMap = new Map<string, { bloodGroup: string; total: number; eligible: number }>();
  const cityMap = new Map<string, { city: string; total: number; eligible: number }>();
  for (const profile of profiles) {
    const eligible = calculateEligibility(profile).eligible;
    const group = groupMap.get(profile.bloodGroup) || { bloodGroup: profile.bloodGroup, total: 0, eligible: 0 };
    group.total += 1;
    if (eligible) group.eligible += 1;
    groupMap.set(profile.bloodGroup, group);
    const key = profile.city.toLowerCase();
    const city = cityMap.get(key) || { city: profile.city, total: 0, eligible: 0 };
    city.total += 1;
    if (eligible) city.eligible += 1;
    cityMap.set(key, city);
  }
  const volume = await db.execute<{ day: string; total: number; fulfilled: number }>(sql`
    select to_char(day, 'YYYY-MM-DD') as day,
      count(er.id)::int as total,
      count(er.id) filter (where er.status = 'fulfilled')::int as fulfilled
    from generate_series(current_date - interval '13 days', current_date, interval '1 day') as day
    left join emergency_requests er on er.created_at::date = day::date
    group by day order by day
  `);
  const byStatus = Object.fromEntries(statusRows.map((row) => [row.status, row.value]));
  const resolved = (byStatus.fulfilled || 0) + (byStatus.closed || 0) + (byStatus.expired || 0);
  const [pendingReports] = await db.select({ value: count() }).from(requestReports).where(eq(requestReports.status, "pending"));
  const audit = await db.select({ id: auditLogs.id, action: auditLogs.action, entityType: auditLogs.entityType, detail: auditLogs.detail, createdAt: auditLogs.createdAt }).from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(8);
  return {
    totals: { users: userCounts.total, blockedUsers: userCounts.blocked, donors: profiles.length, pendingReports: pendingReports.value },
    requestsByStatus: byStatus,
    requestsByUrgency: Object.fromEntries(urgencyRows.map((row) => [row.urgency, row.value])),
    fulfillmentRate: resolved ? Math.round(((byStatus.fulfilled || 0) / resolved) * 1000) / 10 : 0,
    donorsByGroup: [...groupMap.values()].sort((a, b) => a.bloodGroup.localeCompare(b.bloodGroup)),
    donorsByCity: [...cityMap.values()].sort((a, b) => b.eligible - a.eligible).slice(0, 10),
    volume: volume.rows,
    audit,
  };
}

export async function adminUsers(input: { search: string; status?: "active" | "blocked"; page: number; limit: number }) {
  const conditions: SQL[] = [];
  if (input.search) conditions.push(or(ilike(users.name, `%${input.search}%`), ilike(users.email, `%${input.search}%`))!);
  if (input.status) conditions.push(eq(users.accountStatus, input.status));
  const where = conditions.length ? and(...conditions) : undefined;
  const rows = await db.select({
    id: users.id, name: users.name, email: users.email, phone: users.phone, role: users.role,
    accountStatus: users.accountStatus, emailVerifiedAt: users.emailVerifiedAt, phoneVerifiedAt: users.phoneVerifiedAt,
    deletedAt: users.deletedAt, createdAt: users.createdAt, bloodGroup: donorProfiles.bloodGroup, city: donorProfiles.city, available: donorProfiles.available,
  }).from(users).leftJoin(donorProfiles, eq(donorProfiles.userId, users.id)).where(where).orderBy(desc(users.createdAt)).limit(input.limit).offset((input.page - 1) * input.limit);
  const [total] = await db.select({ value: count() }).from(users).where(where);
  return { users: rows, pagination: { page: input.page, limit: input.limit, total: total.value, pages: Math.max(1, Math.ceil(total.value / input.limit)) } };
}

export async function adminRequests(input: { status?: "open" | "fulfilled" | "closed" | "expired"; urgency?: "critical" | "urgent" | "standard"; page: number; limit: number }) {
  await expireDueRequests();
  const conditions: SQL[] = [];
  if (input.status) conditions.push(eq(emergencyRequests.status, input.status));
  if (input.urgency) conditions.push(eq(emergencyRequests.urgency, input.urgency));
  const where = conditions.length ? and(...conditions) : undefined;
  const rows = await db.select({ request: emergencyRequests, requesterName: users.name, requesterEmail: users.email, reports: sql<number>`(select count(*)::int from request_reports rr where rr.request_id = ${emergencyRequests.id})` }).from(emergencyRequests).leftJoin(users, eq(users.id, emergencyRequests.requesterId)).where(where).orderBy(desc(emergencyRequests.createdAt)).limit(input.limit).offset((input.page - 1) * input.limit);
  const [total] = await db.select({ value: count() }).from(emergencyRequests).where(where);
  return { requests: rows, pagination: { page: input.page, limit: input.limit, total: total.value, pages: Math.max(1, Math.ceil(total.value / input.limit)) } };
}

export async function adminReports(status: "pending" | "resolved" | "dismissed" = "pending") {
  return db.select({ report: requestReports, request: emergencyRequests, reporterName: users.name }).from(requestReports).innerJoin(emergencyRequests, eq(emergencyRequests.id, requestReports.requestId)).leftJoin(users, eq(users.id, requestReports.reporterId)).where(eq(requestReports.status, status)).orderBy(desc(requestReports.createdAt)).limit(100);
}

export async function performAdminAction(admin: User, input: { action: "block_user"; userId: string; reason: string } | { action: "unblock_user"; userId: string } | { action: "resolve_report"; reportId: string; closeRequest: boolean } | { action: "dismiss_report"; reportId: string }) {
  if (input.action === "block_user" || input.action === "unblock_user") {
    if (input.userId === admin.id) throw new ApiError(409, "You cannot change your own account status.", "self_moderation");
    const [target] = await db.select().from(users).where(eq(users.id, input.userId)).limit(1);
    if (!target || target.deletedAt) throw new ApiError(404, "Active user not found.", "not_found");
    if (target.role === "admin") throw new ApiError(403, "Administrator accounts cannot be moderated here.", "admin_target");
    const blocking = input.action === "block_user";
    await db.transaction(async (tx) => {
      await tx.update(users).set({ accountStatus: blocking ? "blocked" : "active", tokenVersion: sql`${users.tokenVersion} + 1`, updatedAt: new Date() }).where(eq(users.id, input.userId));
      if (blocking) await tx.update(emergencyRequests).set({ status: "closed", updatedAt: new Date() }).where(and(eq(emergencyRequests.requesterId, input.userId), inArray(emergencyRequests.status, ["open", "fulfilled"])));
      await tx.insert(auditLogs).values({ actorId: admin.id, action: input.action, entityType: "user", entityId: input.userId, detail: blocking ? input.reason : "Account restored after review" });
    });
    return { updated: true };
  }
  const [report] = await db.select().from(requestReports).where(eq(requestReports.id, input.reportId)).limit(1);
  if (!report || report.status !== "pending") throw new ApiError(404, "Pending report not found.", "not_found");
  const status = input.action === "resolve_report" ? "resolved" : "dismissed";
  await db.transaction(async (tx) => {
    await tx.update(requestReports).set({ status, reviewedBy: admin.id, reviewedAt: new Date() }).where(eq(requestReports.id, input.reportId));
    if (input.action === "resolve_report" && input.closeRequest) {
      await tx.update(emergencyRequests).set({ status: "closed", updatedAt: new Date() }).where(and(eq(emergencyRequests.id, report.requestId), inArray(emergencyRequests.status, ["open", "fulfilled"])));
    }
    await tx.insert(auditLogs).values({ actorId: admin.id, action: input.action, entityType: "request_report", entityId: input.reportId, detail: input.action === "resolve_report" && input.closeRequest ? "Report upheld; request closed" : `Report ${status}` });
  });
  return { updated: true };
}

