import { SearchExperience } from "./search-experience";
import type { BloodGroup } from "@/lib/domain/blood";

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const value = (key: string) => typeof params[key] === "string" ? params[key] as string : "";
  return <SearchExperience initial={{ bloodGroup: value("bloodGroup") || "O+", city: value("city"), pinCode: value("pinCode"), compatible: value("compatible") !== "false" } as { bloodGroup: BloodGroup; city: string; pinCode: string; compatible: boolean }}/>;
}
