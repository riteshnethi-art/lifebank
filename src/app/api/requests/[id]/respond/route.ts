import { z } from "zod";
import { apiRoute, body, json, pathId } from "@/lib/http";
import { requireUser } from "@/server/auth";
import { rateLimit } from "@/server/rate-limit";
import { respondToRequest } from "@/server/services/request-service";

export const POST = apiRoute(async (request) => {
  const user = await requireUser(request);
  await rateLimit("request_response", user.id, 30, 3600);
  const { action } = await body(request, z.object({ action: z.enum(["accepted", "declined"]) }));
  return json(await respondToRequest(pathId(request, "requests"), user, action));
});
