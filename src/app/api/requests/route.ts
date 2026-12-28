import { z } from "zod";
import { apiRoute, body, clientIp, json, query } from "@/lib/http";
import { requestSchema } from "@/lib/validation";
import { currentUser, requireUser } from "@/server/auth";
import { rateLimit } from "@/server/rate-limit";
import { createEmergencyRequest, getRequests } from "@/server/services/request-service";

export const GET = apiRoute(async (request) => {
  const input = query(request, z.object({
    scope: z.enum(["public", "mine", "matched"]).default("public"),
    status: z.enum(["open", "fulfilled", "closed", "expired"]).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(30).default(12),
  }));
  const viewer = await currentUser(request);
  if (input.scope !== "public" && !viewer) return json({ requests: [], pagination: { page: 1, limit: input.limit, total: 0, pages: 1 } });
  return json(await getRequests({ ...input, userId: viewer?.id }));
});

export const POST = apiRoute(async (request) => {
  const user = await requireUser(request);
  await rateLimit("request_create_ip", clientIp(request), 12, 3600);
  await rateLimit("request_create_user", user.id, 6, 3600);
  const input = await body(request, requestSchema);
  return json(await createEmergencyRequest(user, input), 201);
});
