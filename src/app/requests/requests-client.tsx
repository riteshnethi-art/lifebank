"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Clock3, MapPin, Plus, Siren } from "lucide-react";
import { api } from "@/lib/client-api";
import type { Pagination, RequestDto } from "@/lib/types";
import { useSession } from "@/components/session-provider";
import { StatusBadge } from "@/components/status-badge";
import { MedicalDisclaimer } from "@/components/disclaimer";

type Scope = "public" | "mine" | "matched";
export type InitialRequests = { requests: RequestDto[]; pagination: Pagination } | null;
export function RequestsPageClient({ initial }: { initial: InitialRequests }) {
  const { user, loading: sessionLoading } = useSession(); const [scope, setScope] = useState<Scope>("public"); const [status, setStatus] = useState("open"); const [requests, setRequests] = useState<RequestDto[]>(initial?.requests ?? []); const [pagination, setPagination] = useState<Pagination | null>(initial?.pagination ?? null); const [busy, setBusy] = useState(!initial); const [page, setPage] = useState(1);
  // The SSR payload already covers the default view; skip only that exact fetch.
  const loadedKey = useRef(initial ? "public|open|1" : "");
  useEffect(() => {
    if (sessionLoading) return;
    const viewKey = `${scope}|${status}|${page}`;
    if (loadedKey.current === viewKey) return;
    loadedKey.current = viewKey;
    let active = true;
    (async () => {
      setBusy(true);
      const params = new URLSearchParams({ scope, page: String(page), limit: "9" });
      if (status) params.set("status", status);
      try {
        const data = await api<{ requests: RequestDto[]; pagination: Pagination }>(`/api/requests?${params}`);
        if (active) { setRequests(data.requests); setPagination(data.pagination); }
      } finally {
        if (active) setBusy(false);
      }
    })();
    return () => { active = false; };
  }, [scope, status, page, sessionLoading]);
  function changeScope(next: Scope) { setScope(next); setStatus(next === "public" ? "open" : ""); setPage(1); }
  return <main className="page-main"><div className="container-shell"><div className="flex flex-col gap-7 md:flex-row md:items-end md:justify-between"><div><p className="eyebrow">Emergency coordination</p><h1 className="display page-title mt-4">Requests that need<br/><em className="text-[#b84440]">a human response.</em></h1></div><Link href="/requests/new" className="btn-primary self-start"><Plus className="h-4 w-4"/>Create blood request</Link></div><div className="mt-8"><MedicalDisclaimer compact/></div><div className="mt-8 flex flex-col gap-4 border-b border-black/10 pb-5 lg:flex-row lg:items-center lg:justify-between"><div className="no-scrollbar flex gap-2 overflow-x-auto">{([{ id: "public", label: "Network requests" }, { id: "matched", label: "Matched to me" }, { id: "mine", label: "My requests" }] as const).map((tab) => <button key={tab.id} onClick={() => changeScope(tab.id)} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors ${scope === tab.id ? "bg-[#342222] text-white" : "bg-[#eee4da] text-[#68554e]"}`}>{tab.label}</button>)}</div><select aria-label="Filter request status" className="input !min-h-10 max-w-44 !py-1 text-sm" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option><option value="open">Open</option><option value="fulfilled">Fulfilled</option><option value="closed">Closed</option><option value="expired">Expired</option></select></div>
      {scope !== "public" && !user && !sessionLoading ? <div className="card mt-8 p-10 text-center"><h2 className="text-xl font-semibold">Sign in to see your private view</h2><p className="mt-3 text-sm text-[#77635b]">Matches and request ownership are tied to your verified account.</p><Link href="/login" className="btn-primary mt-5">Sign in</Link></div> : <><div className="mt-7 min-h-64"><AnimatePresence mode="wait"><motion.div key={`${scope}-${status}-${page}-${busy}`} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{requests.map((request) => <article key={request.id} className="card flex flex-col p-6"><div className="flex items-start justify-between"><span className="display text-5xl text-[#b73537]">{request.bloodGroup}</span><div className="flex flex-col items-end gap-2"><StatusBadge status={request.urgency}/><StatusBadge status={request.status}/></div></div><h2 className="mt-5 text-lg font-semibold leading-6">{request.hospitalName}</h2><p className="mt-3 flex items-center gap-2 text-xs text-[#77635b]"><MapPin className="h-4 w-4"/>{request.city} · {request.pinCode}</p><p className="mt-2 flex items-center gap-2 text-xs text-[#77635b]"><Clock3 className="h-4 w-4"/>{request.status === "open" ? `Expires ${new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(request.expiresAt))}` : `Created ${new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(request.createdAt))}`}</p><div className="mt-5"><div className="flex justify-between text-xs font-semibold"><span>{request.acceptedUnits} accepted</span><span>{request.unitsNeeded} needed</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#e4d9ce]"><motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, request.acceptedUnits / request.unitsNeeded * 100)}%` }} className="h-full bg-[#c53c39]"/></div></div><Link href={`/requests/${request.id}`} className="mt-6 flex items-center justify-between border-t border-black/10 pt-4 text-sm font-bold text-[#9f3333]">{request.isOwner ? "Manage request" : request.status === "open" ? "Review & respond" : "View request"}<ArrowRight className="h-4 w-4"/></Link></article>)}</motion.div></AnimatePresence>{!busy && requests.length === 0 && <div className="card p-12 text-center"><Siren className="mx-auto h-8 w-8 text-[#b84440]"/><h2 className="mt-4 text-xl font-semibold">No requests in this view</h2><p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#77635b]">{scope === "matched" ? "You have no compatible local request alerts yet. Keep your availability current and check your notification center." : scope === "mine" ? "Create a request only for a genuine hospital requirement. Daily and active caps protect donors from spam." : "Try another status filter or check back later."}</p>{scope === "mine" && <Link href="/requests/new" className="btn-primary mt-5">Create a genuine request</Link>}</div>}{busy && <p className="py-20 text-center text-sm text-[#77635b]">Loading live requests…</p>}</div>{pagination && pagination.pages > 1 && <div className="mt-8 flex items-center justify-center gap-4"><button className="btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span className="text-sm">Page {page} of {pagination.pages}</span><button className="btn-secondary" disabled={page >= pagination.pages} onClick={() => setPage(page + 1)}>Next</button></div>}</>}
    </div></main>;
}
