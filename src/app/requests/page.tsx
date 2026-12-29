import { RequestsPageClient, type InitialRequests } from "./requests-client";
import { getRequests } from "@/server/services/request-service";

// Server-render the first public page of open requests so the board is visible
// in the initial HTML (SEO + no empty shell without client JS).
export const dynamic = "force-dynamic";

export default async function RequestsPage() {
  let initial: InitialRequests = null;
  try {
    const data = await getRequests({ scope: "public", status: "open", page: 1, limit: 9 });
    initial = {
      requests: data.requests.map((request) => ({
        ...request,
        neededBy: new Date(request.neededBy).toISOString(),
        expiresAt: new Date(request.expiresAt).toISOString(),
        createdAt: new Date(request.createdAt).toISOString(),
      })),
      pagination: data.pagination,
    };
  } catch {
    initial = null;
  }
  return <RequestsPageClient initial={initial} />;
}
