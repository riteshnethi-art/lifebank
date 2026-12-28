import { apiRoute, json } from "@/lib/http";
import { clearSession } from "@/server/auth";

export const POST = apiRoute(async () => {
  const response = json({ signedOut: true });
  clearSession(response);
  return response;
});
