import { apiRoute, json } from "@/lib/http";
import { getPublicStats } from "@/server/services/stats-service";

export const GET = apiRoute(async () => json(await getPublicStats()));
