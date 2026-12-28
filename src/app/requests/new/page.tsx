import { NewRequestForm } from "./new-request-form";
import type { BloodGroup } from "@/lib/domain/blood";

export default async function NewRequestPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams; const value = (key: string) => typeof params[key] === "string" ? params[key] as string : "";
  return <NewRequestForm initial={{ bloodGroup: (value("bloodGroup") || "O+") as BloodGroup, city: value("city"), pinCode: value("pinCode") }}/>;
}
