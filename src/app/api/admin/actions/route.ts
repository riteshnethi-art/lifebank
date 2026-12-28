import { apiRoute, body, json } from "@/lib/http";
import { adminActionSchema } from "@/lib/validation";
import { requireAdmin } from "@/server/auth";
import { performAdminAction } from "@/server/services/admin-service";

export const POST = apiRoute(async (request) => {
  const admin = await requireAdmin(request);
  const input = await body(request, adminActionSchema);
  return json(await performAdminAction(admin, input));
});
