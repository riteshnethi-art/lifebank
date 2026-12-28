import { z } from "zod";
import { apiRoute, body, json } from "@/lib/http";
import { requireUser } from "@/server/auth";
import { rateLimit } from "@/server/rate-limit";
import { resendVerification } from "@/server/services/auth-service";

export const POST = apiRoute(async (request) => {
  const user = await requireUser(request);
  const { kind } = await body(request, z.object({ kind: z.enum(["email", "phone"]) }));
  await rateLimit(`resend_${kind}`, user.id, 4, 900);
  const token = await resendVerification(user, kind);
  return json({ sent: true, developmentToken: token });
});
