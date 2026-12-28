import { apiRoute, body, json, pathId } from "@/lib/http";
import { reportSchema } from "@/lib/validation";
import { requireUser } from "@/server/auth";
import { rateLimit } from "@/server/rate-limit";
import { submitRequestReport } from "@/server/services/request-service";

export const POST = apiRoute(async (request) => {
  const user = await requireUser(request);
  await rateLimit("request_report", user.id, 10, 86400);
  const input = await body(request, reportSchema);
  const report = await submitRequestReport(pathId(request, "requests"), user, input.reason, input.details);
  return json({ report, message: "Report sent for administrator review." }, 201);
});
