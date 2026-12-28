import { z } from "zod";
import { apiRoute, body, clientIp, json } from "@/lib/http";
import { passwordSchema } from "@/lib/validation";
import { clearSession } from "@/server/auth";
import { rateLimit } from "@/server/rate-limit";
import { resetPassword } from "@/server/services/auth-service";

export const POST = apiRoute(async (request) => {
  const input = await body(request, z.object({ token: z.string().length(64), password: passwordSchema }));
  await rateLimit("reset_password", clientIp(request), 6, 3600);
  await resetPassword(input.token, input.password);
  const response = json({ reset: true, message: "Password updated. Sign in with your new password." });
  clearSession(response);
  return response;
});
