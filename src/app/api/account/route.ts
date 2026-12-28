import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { donorProfiles, emergencyRequests, notifications, users, verificationTokens } from "@/db/schema";
import { apiRoute, body, json } from "@/lib/http";
import { clearSession, requireUser } from "@/server/auth";
import { checkPassword } from "@/server/services/auth-service";

export const DELETE = apiRoute(async (request) => {
  const user = await requireUser(request);
  const { password, confirmation } = await body(request, z.object({ password: z.string().min(1), confirmation: z.literal("DELETE MY ACCOUNT") }));
  await checkPassword(user, confirmation ? password : "");
  const passwordHash = await bcrypt.hash(randomBytes(32).toString("hex"), 12);
  await db.transaction(async (tx) => {
    await tx.update(emergencyRequests).set({ requesterId: null, status: "closed", updatedAt: new Date() }).where(and(eq(emergencyRequests.requesterId, user.id), eq(emergencyRequests.status, "open")));
    await tx.update(emergencyRequests).set({ requesterId: null, updatedAt: new Date() }).where(eq(emergencyRequests.requesterId, user.id));
    await tx.delete(donorProfiles).where(eq(donorProfiles.userId, user.id));
    await tx.delete(notifications).where(eq(notifications.userId, user.id));
    await tx.delete(verificationTokens).where(eq(verificationTokens.userId, user.id));
    await tx.update(users).set({
      name: "Deleted account",
      email: `deleted-${user.id}@anonymized.invalid`,
      phone: null,
      passwordHash,
      role: "user",
      accountStatus: "blocked",
      emailVerifiedAt: null,
      phoneVerifiedAt: null,
      tokenVersion: sql`${users.tokenVersion} + 1`,
      deletedAt: new Date(),
      updatedAt: new Date(),
    }).where(eq(users.id, user.id));
  });
  const response = json({ deleted: true, message: "Personal data removed and open requests closed." });
  clearSession(response);
  return response;
});
