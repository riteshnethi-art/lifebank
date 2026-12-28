import { VerifyPanel } from "./verify-panel";

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string; otp?: string }> }) {
  const params = await searchParams;
  return <VerifyPanel initialToken={params.token || ""} initialOtp={params.otp || ""}/>;
}
