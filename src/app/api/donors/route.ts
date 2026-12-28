import { apiRoute, clientIp, json, query } from "@/lib/http";
import { donorSearchSchema } from "@/lib/validation";
import { rateLimit } from "@/server/rate-limit";
import { searchDonors } from "@/server/services/donor-service";

export const GET = apiRoute(async (request) => {
  await rateLimit("donor_search", clientIp(request), 80, 60);
  const input = query(request, donorSearchSchema);
  return json(await searchDonors(input));
});
