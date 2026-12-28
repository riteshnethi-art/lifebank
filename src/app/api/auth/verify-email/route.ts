import { z } from "zod";
import { apiRoute, body, clientIp, json } from "@/lib/http";
import { publicUser } from "@/server/auth";
import { rateLimit } from "@/server/rate-limit";
import { verifyEmail } from "@/server/services/auth-service";

export const POST = apiRoute(async (request) => {
  const { token } = await body(request, z.object({ token: z.string().length(64) }));
  await rateLimit("verify_email", clientIp(request), 10, 900);
  const user = await verifyEmail(token);
  return json({ user: publicUser(user), verified: true });
});
