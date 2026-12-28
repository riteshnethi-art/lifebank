import { and, count, desc, eq, gte, inArray, lte, ne } from "drizzle-orm";
import { db } from "@/db";
import { emergencyRequests, notifications, requestResponses, requestReports, users } from "@/db/schema";
import type { EmergencyRequestInput } from "@/lib/validation";
import { urgencyExpiry } from "@/lib/domain/blood";

export async function expireDueRequests() {
  return db.update(emergencyRequests).set({ status: "expired", updatedAt: new Date() }).where(and(eq(emergencyRequests.status, "open"), lte(emergencyRequests.expiresAt, new Date()))).returning({ id: emergencyRequests.id });
}

export async function createRequest(userId: string, input: EmergencyRequestInput) {
  const now = new Date();
  const [request] = await db.insert(emergencyRequests).values({
    ...input,
    requesterId: userId,
    notes: input.notes || null,
    neededBy: urgencyExpiry(input.urgency, now),
    expiresAt: urgencyExpiry(input.urgency, now),
  }).returning();
  return request;
}

export async function requestById(id: string) {
  const [request] = await db.select().from(emergencyRequests).where(eq(emergencyRequests.id, id)).limit(1);
  return request || null;
}

export async function activeRequestCount(userId: string) {
  const [result] = await db.select({ value: count() }).from(emergencyRequests).where(and(eq(emergencyRequests.requesterId, userId), inArray(emergencyRequests.status, ["open", "fulfilled"])));
  return result.value;
}

export async function dailyRequestCount(userId: string) {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  const [result] = await db.select({ value: count() }).from(emergencyRequests).where(and(eq(emergencyRequests.requesterId, userId), gte(emergencyRequests.createdAt, start)));
  return result.value;
}

export async function listRequests(input: {
  scope: "public" | "mine" | "matched";
  userId?: string;
  status?: "open" | "fulfilled" | "closed" | "expired";
  page: number;
  limit: number;
}) {
  const conditions = [];
  if (input.scope === "mine") conditions.push(eq(emergencyRequests.requesterId, input.userId!));
  if (input.scope === "public") conditions.push(ne(emergencyRequests.status, "closed"));
  if (input.status) conditions.push(eq(emergencyRequests.status, input.status));
  const where = conditions.length ? and(...conditions) : undefined;
  const base = input.scope === "matched"
    ? db.select({ request: emergencyRequests }).from(emergencyRequests).innerJoin(notifications, and(eq(notifications.requestId, emergencyRequests.id), eq(notifications.userId, input.userId!), eq(notifications.kind, "request_match"))).where(where).$dynamic()
    : db.select({ request: emergencyRequests }).from(emergencyRequests).where(where).$dynamic();
  const rows = await base.orderBy(desc(emergencyRequests.createdAt)).limit(input.limit).offset((input.page - 1) * input.limit);
  const all = input.scope === "matched"
    ? await db.select({ request: emergencyRequests }).from(emergencyRequests).innerJoin(notifications, and(eq(notifications.requestId, emergencyRequests.id), eq(notifications.userId, input.userId!), eq(notifications.kind, "request_match"))).where(where)
    : await db.select({ request: emergencyRequests }).from(emergencyRequests).where(where);
  return { requests: rows.map((row) => row.request), total: all.length };
}

export async function responsesForRequest(requestId: string) {
  return db.select({
    id: requestResponses.id,
    requestId: requestResponses.requestId,
    donorId: requestResponses.donorId,
    status: requestResponses.status,
    createdAt: requestResponses.createdAt,
    donorName: users.name,
    donorPhone: users.phone,
  }).from(requestResponses).innerJoin(users, eq(users.id, requestResponses.donorId)).where(eq(requestResponses.requestId, requestId)).orderBy(desc(requestResponses.createdAt));
}

export async function reportRequest(requestId: string, reporterId: string, reason: string, details: string) {
  const [report] = await db.insert(requestReports).values({ requestId, reporterId, reason, details: details || null }).onConflictDoNothing().returning();
  return report || null;
}
