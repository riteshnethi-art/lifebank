import { ShieldCheck } from "lucide-react";

export function MedicalDisclaimer({ dark = false, compact = false }: { dark?: boolean; compact?: boolean }) {
  return <aside className={`flex gap-3 rounded-2xl border p-4 text-sm leading-relaxed ${dark ? "border-white/15 bg-white/[0.06] text-[#eaded7]" : "border-[#dccfc2] bg-[#fffaf3] text-[#65554e]"}`}><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#df3b36]"/><p><strong className={dark ? "text-white" : "text-[#332724]"}>Medical screening stays with the blood bank.</strong>{!compact && " LifeBank only connects donors and requesters. The blood bank performs final medical screening, infectious-disease testing, blood-group confirmation, and cross-matching. Eligibility here is guidance, never medical clearance."}</p></aside>;
}
