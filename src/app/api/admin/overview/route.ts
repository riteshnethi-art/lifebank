import { z } from "zod";
import { apiRoute, json, query } from "@/lib/http";
import { requireAdmin } from "@/server/auth";
import { adminReports, adminRequests, adminStats, adminUsers } from "@/server/services/admin-service";

export const GET = apiRoute(async (request) => {
  await requireAdmin(request);
  const input = query(request, z.object({
    resource: z.enum(["stats", "users", "requests", "reports"]).default("stats"),
    search: z.string().trim().max(120).default(""),
    status: z.string().optional(),
    urgency: z.enum(["critical", "urgent", "standard"]).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  }));
  if (input.resource === "stats") return json(await adminStats());
  if (input.resource === "users") return json(await adminUsers({ search: input.search, status: input.status === "active" || input.status === "blocked" ? input.status : undefined, page: input.page, limit: input.limit }));
  if (input.resource === "requests") return json(await adminRequests({ status: ["open", "fulfilled", "closed", "expired"].includes(input.status || "") ? input.status as "open" | "fulfilled" | "closed" | "expired" : undefined, urgency: input.urgency, page: input.page, limit: input.limit }));
  return json({ reports: await adminReports(input.status === "resolved" || input.status === "dismissed" ? input.status : "pending") });
});
