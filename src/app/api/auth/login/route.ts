import { apiRoute, body, clientIp, json } from "@/lib/http";
import { loginSchema } from "@/lib/validation";
import { publicUser, setSession } from "@/server/auth";
import { rateLimit } from "@/server/rate-limit";
import { authenticate } from "@/server/services/auth-service";

export const POST = apiRoute(async (request) => {
  const input = await body(request, loginSchema);
  await rateLimit("login", `${clientIp(request)}:${input.email}`, 8, 900);
  const user = await authenticate(input.email, input.password);
  const response = json({ user: publicUser(user) });
  setSession(response, user);
  return response;
});
