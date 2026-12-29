import { HomeExperience, type PublicStats } from "./home-experience";
import { getPublicStats } from "@/server/services/stats-service";

// Render on each request so live counters and open requests are present in the
// first HTML response (no "—" placeholders or client-only loading state).
export const dynamic = "force-dynamic";

export default async function Page() {
  let stats: PublicStats | null = null;
  try {
    stats = await getPublicStats();
  } catch {
    stats = null;
  }
  return <HomeExperience initialStats={stats} />;
}
