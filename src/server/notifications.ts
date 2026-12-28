import { createHash, randomInt, randomBytes } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import nodemailer from "nodemailer";
import { db } from "@/db";
import { verificationTokens } from "@/db/schema";
import { ApiError } from "@/lib/http";

export type NotificationChannel = {
  sendEmail(to: string, subject: string, message: string): Promise<void>;
  sendSms(to: string, message: string): Promise<void>;
};

export const notificationChannel: NotificationChannel = {
  async sendEmail(to, subject, message) {
    if (process.env.NOTIFICATION_DRIVER === "smtp" && process.env.SMTP_URL) {
      const transport = nodemailer.createTransport(process.env.SMTP_URL);
      await transport.sendMail({ from: process.env.EMAIL_FROM || "LifeBank <no-reply@example.local>", to, subject, text: message });
      return;
    }
    console.info(`[console email] to=${to} subject=${subject}\n${message}`);
  },
  async sendSms(to, message) {
    if (process.env.SMS_WEBHOOK_URL) {
      const response = await fetch(process.env.SMS_WEBHOOK_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ to, message }),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error("SMS provider rejected the message");
      return;
    }
    console.info(`[console sms] to=${to}\n${message}`);
  },
};

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function issueVerification(userId: string, purpose: "email" | "phone" | "password_reset") {
  const raw = purpose === "phone" ? String(randomInt(100000, 1000000)) : randomBytes(32).toString("hex");
  const ttlMinutes = purpose === "phone" ? 10 : purpose === "password_reset" ? 30 : 60 * 24;
  await db.insert(verificationTokens).values({
    userId,
    purpose,
    tokenHash: hash(raw),
    expiresAt: new Date(Date.now() + ttlMinutes * 60_000),
  });
  return raw;
}

export async function consumeVerification(raw: string, purpose: "email" | "phone" | "password_reset") {
  const [token] = await db
    .update(verificationTokens)
    .set({ consumedAt: new Date() })
    .where(
      and(
        eq(verificationTokens.tokenHash, hash(raw)),
        eq(verificationTokens.purpose, purpose),
        isNull(verificationTokens.consumedAt),
        gt(verificationTokens.expiresAt, new Date()),
      ),
    )
    .returning();
  if (!token) throw new ApiError(400, "This code or link is invalid, expired, or already used.", "invalid_token");
  return token;
}

export function developmentToken(raw: string): string | undefined {
  return process.env.DEV_MAILBOX === "true" ? raw : undefined;
}
