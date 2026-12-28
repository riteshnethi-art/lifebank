import { z } from "zod";
import { apiRoute, body, clientIp, json } from "@/lib/http";
import { rateLimit } from "@/server/rate-limit";
import { forgotPassword } from "@/server/services/auth-service";

export const POST = apiRoute(async (request) => {
  const { email } = await body(request, z.object({ email: z.string().trim().toLowerCase().email() }));
  await rateLimit("forgot_password", `${clientIp(request)}:${email}`, 4, 3600);
  const result = await forgotPassword(email);
  return json({ message: "If that account exists, a reset link has been sent.", developmentToken: result.developmentToken });
});
