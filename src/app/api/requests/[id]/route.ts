import { z } from "zod";
import { apiRoute, body, json, pathId } from "@/lib/http";
import { currentUser, requireUser } from "@/server/auth";
import { changeRequestStatus, getRequestDetail } from "@/server/services/request-service";

export const GET = apiRoute(async (request) => {
  const viewer = await currentUser(request);
  return json(await getRequestDetail(pathId(request, "requests"), viewer || undefined));
});

export const PATCH = apiRoute(async (request) => {
  const user = await requireUser(request);
  const input = await body(request, z.object({ status: z.enum(["fulfilled", "closed"]) }));
  return json({ request: await changeRequestStatus(pathId(request, "requests"), user, input.status) });
});
