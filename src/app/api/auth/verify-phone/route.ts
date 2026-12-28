import { z } from "zod";
import { apiRoute, body, json } from "@/lib/http";
import { publicUser, requireUser } from "@/server/auth";
import { rateLimit } from "@/server/rate-limit";
import { verifyPhone } from "@/server/services/auth-service";

export const POST = apiRoute(async (request) => {
  const user = await requireUser(request);
  const { otp } = await body(request, z.object({ otp: z.string().regex(/^\d{6}$/) }));
  await rateLimit("verify_phone", user.id, 8, 900);
  const updated = await verifyPhone(user, otp);
  return json({ user: publicUser(updated), verified: true });
});
