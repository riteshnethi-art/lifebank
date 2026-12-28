import { apiRoute, body, clientIp, json } from "@/lib/http";
import { registerSchema } from "@/lib/validation";
import { publicUser, setSession } from "@/server/auth";
import { rateLimit } from "@/server/rate-limit";
import { registerAccount } from "@/server/services/auth-service";

export const POST = apiRoute(async (request) => {
  const input = await body(request, registerSchema);
  await rateLimit("register", clientIp(request), 5, 3600);
  const result = await registerAccount(input);
  const response = json({ user: publicUser(result.user), development: { emailToken: result.emailToken, phoneOtp: result.phoneOtp } }, 201);
  setSession(response, result.user);
  return response;
});

