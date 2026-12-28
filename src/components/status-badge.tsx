import { CircleAlert, Clock3, CheckCircle2, XCircle } from "lucide-react";

export function StatusBadge({ status }: { status: "open" | "fulfilled" | "closed" | "expired" | "critical" | "urgent" | "standard" | "accepted" | "declined" }) {
  const styles: Record<string, string> = { open:"bg-[#edf4e8] text-[#426437]", fulfilled:"bg-[#e6f2eb] text-[#276246]", closed:"bg-[#eee9e4] text-[#655b56]", expired:"bg-[#eee9e4] text-[#655b56]", critical:"bg-[#fee7e2] text-[#a12626]", urgent:"bg-[#fff0d7] text-[#8a5819]", standard:"bg-[#e9eef5] text-[#405977]", accepted:"bg-[#e6f2eb] text-[#276246]", declined:"bg-[#eee9e4] text-[#655b56]" };
  const Icon = status === "critical" ? CircleAlert : status === "fulfilled" || status === "accepted" ? CheckCircle2 : status === "closed" || status === "expired" || status === "declined" ? XCircle : Clock3;
  return <span className={`badge ${styles[status]}`}><Icon className="h-3 w-3"/>{status}</span>;
}
