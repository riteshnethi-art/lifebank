import { and, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";
import { ApiError } from "@/lib/http";

/** Atomic PostgreSQL fixed-window limiter; works across multiple app instances. */
export async function rateLimit(name: string, identity: string, limit: number, windowSeconds: number): Promise<void> {
  const windowStart = new Date(Math.floor(Date.now() / (windowSeconds * 1000)) * windowSeconds * 1000);
  const key = `${name}:${identity}`;
  const [bucket] = await db
    .insert(rateLimits)
    .values({ key, windowStart })
    .onConflictDoUpdate({
      target: [rateLimits.key, rateLimits.windowStart],
      set: { count: sql`${rateLimits.count} + 1` },
    })
    .returning({ count: rateLimits.count });
  if (bucket.count > limit) {
    throw new ApiError(429, `Too many attempts. Try again after ${Math.ceil(windowSeconds / 60)} minute(s).`, "rate_limited");
  }
  if (Math.random() < 0.02) {
    await db.delete(rateLimits).where(and(lt(rateLimits.windowStart, new Date(Date.now() - 86_400_000))));
  }
}
