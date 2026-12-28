import jwt, { type JwtPayload } from "jsonwebtoken";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, type User } from "@/db/schema";
import { ApiError } from "@/lib/http";

export const SESSION_COOKIE = "lifebank_session";
const CSRF_COOKIE = "lifebank_csrf";

function secret(): string {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) throw new Error("JWT_SECRET must contain at least 32 characters");
  return value;
}

export function signSession(user: Pick<User, "id" | "role" | "tokenVersion">): string {
  return jwt.sign({ role: user.role, version: user.tokenVersion }, secret(), {
    subject: user.id,
    expiresIn: "7d",
    issuer: "lifebank",
    audience: "lifebank-web",
  });
}

export function setSession(response: NextResponse, user: Pick<User, "id" | "role" | "tokenVersion">): void {
  response.cookies.set(SESSION_COOKIE, signSession(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearSession(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
  response.cookies.set(CSRF_COOKIE, "", { httpOnly: false, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
}

export function publicUser(user: User) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    emailVerified: !!user.emailVerifiedAt,
    phoneVerified: !!user.phoneVerifiedAt,
    createdAt: user.createdAt,
  };
}

async function fromToken(token?: string): Promise<User | null> {
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, secret(), { issuer: "lifebank", audience: "lifebank-web" }) as JwtPayload;
    if (!decoded.sub || typeof decoded.version !== "number") return null;
    const [user] = await db.select().from(users).where(eq(users.id, decoded.sub)).limit(1);
    if (!user || user.tokenVersion !== decoded.version || user.accountStatus !== "active" || user.deletedAt) return null;
    return user;
  } catch {
    return null;
  }
}

export async function currentUser(request: NextRequest): Promise<User | null> {
  return fromToken(request.cookies.get(SESSION_COOKIE)?.value);
}

export async function requireUser(request: NextRequest): Promise<User> {
  const user = await currentUser(request);
  if (!user) throw new ApiError(401, "Sign in to continue.", "unauthorized");
  return user;
}

export async function requireAdmin(request: NextRequest): Promise<User> {
  const user = await requireUser(request);
  if (user.role !== "admin") throw new ApiError(403, "Administrator access is required.", "admin_required");
  return user;
}

export async function serverSession() {
  const store = await cookies();
  const user = await fromToken(store.get(SESSION_COOKIE)?.value);
  return user ? publicUser(user) : null;
}
