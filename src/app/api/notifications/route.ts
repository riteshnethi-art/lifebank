import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { apiRoute, body, json } from "@/lib/http";
import { requireUser } from "@/server/auth";

export const GET = apiRoute(async (request) => {
  const user = await requireUser(request);
  const rows = await db.select().from(notifications).where(eq(notifications.userId, user.id)).orderBy(desc(notifications.createdAt)).limit(60);
  return json({ notifications: rows });
});

export const PATCH = apiRoute(async (request) => {
  const user = await requireUser(request);
  const input = await body(request, z.object({ id: z.string().uuid() }));
  const [notification] = await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.id, input.id), eq(notifications.userId, user.id))).returning();
  return json({ updated: !!notification });
});
