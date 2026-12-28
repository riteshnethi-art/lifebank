import bcrypt from "bcryptjs";
import { eq, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { users, type User } from "@/db/schema";
import { ApiError } from "@/lib/http";
import type { RegisterInput } from "@/lib/validation";
import { consumeVerification, developmentToken, issueVerification, notificationChannel } from "@/server/notifications";

const BCRYPT_ROUNDS = 12;
const dummyHash = bcrypt.hashSync("timing-safe-placeholder", BCRYPT_ROUNDS);
const origin = () => process.env.APP_ORIGIN || "http://localhost:3000";

export async function registerAccount(input: RegisterInput) {
  const [existing] = await db
    .select({ id: users.id, email: users.email, phone: users.phone })
    .from(users)
    .where(or(eq(users.email, input.email), eq(users.phone, input.phone)))
    .limit(1);
  if (existing) {
    const field = existing.email === input.email ? "email" : "phone";
    throw new ApiError(409, `An account already uses this ${field}.`, "account_exists", { [field]: ["Already registered."] });
  }
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const [user] = await db.insert(users).values({ ...input, passwordHash }).returning();
  const emailToken = await issueVerification(user.id, "email");
  const phoneOtp = await issueVerification(user.id, "phone");
  await Promise.allSettled([
    notificationChannel.sendEmail(user.email, "Verify your LifeBank email", `Welcome, ${user.name}. Verify your email: ${origin()}/verify?token=${emailToken}`),
    notificationChannel.sendSms(user.phone!, `Your LifeBank verification code is ${phoneOtp}. It expires in 10 minutes.`),
  ]);
  return { user, emailToken: developmentToken(emailToken), phoneOtp: developmentToken(phoneOtp) };
}

export async function authenticate(email: string, password: string): Promise<User> {
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const valid = await bcrypt.compare(password, user?.passwordHash || dummyHash);
  if (!user || !valid) throw new ApiError(401, "Email or password is incorrect.", "invalid_credentials");
  if (user.accountStatus === "blocked" || user.deletedAt) {
    throw new ApiError(403, "This account is not available. Contact support if you believe this is an error.", "account_blocked");
  }
  return user;
}

export async function verifyEmail(raw: string): Promise<User> {
  const token = await consumeVerification(raw, "email");
  const [user] = await db.update(users).set({ emailVerifiedAt: new Date(), updatedAt: new Date() }).where(eq(users.id, token.userId)).returning();
  return user;
}

export async function verifyPhone(user: User, raw: string): Promise<User> {
  const token = await consumeVerification(raw, "phone");
  if (token.userId !== user.id) throw new ApiError(400, "This code does not belong to your account.", "invalid_token");
  const [updated] = await db.update(users).set({ phoneVerifiedAt: new Date(), updatedAt: new Date() }).where(eq(users.id, user.id)).returning();
  return updated;
}

export async function resendVerification(user: User, kind: "email" | "phone") {
  if (kind === "email" && user.emailVerifiedAt) throw new ApiError(409, "Email is already verified.", "already_verified");
  if (kind === "phone" && user.phoneVerifiedAt) throw new ApiError(409, "Phone is already verified.", "already_verified");
  const raw = await issueVerification(user.id, kind);
  if (kind === "email") {
    await notificationChannel.sendEmail(user.email, "Verify your LifeBank email", `Verify your email: ${origin()}/verify?token=${raw}`);
  } else if (user.phone) {
    await notificationChannel.sendSms(user.phone, `Your LifeBank verification code is ${raw}. It expires in 10 minutes.`);
  }
  return developmentToken(raw);
}

export async function forgotPassword(email: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user || user.deletedAt) return { developmentToken: undefined };
  const raw = await issueVerification(user.id, "password_reset");
  await notificationChannel.sendEmail(user.email, "Reset your LifeBank password", `Reset within 30 minutes: ${origin()}/reset-password?token=${raw}`);
  return { developmentToken: developmentToken(raw) };
}

export async function resetPassword(raw: string, password: string) {
  const token = await consumeVerification(raw, "password_reset");
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  await db
    .update(users)
    .set({ passwordHash, tokenVersion: sql`${users.tokenVersion} + 1`, updatedAt: new Date() })
    .where(eq(users.id, token.userId));
}

export async function checkPassword(user: User, password: string): Promise<void> {
  if (!(await bcrypt.compare(password, user.passwordHash))) throw new ApiError(403, "Password is incorrect.", "invalid_password");
}
