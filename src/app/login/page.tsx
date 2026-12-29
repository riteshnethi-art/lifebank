"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { AuthFooter, AuthShell } from "@/components/auth-shell";
import { api, ClientApiError } from "@/lib/client-api";
import { useSession } from "@/components/session-provider";

// Audit Finding S-1: never render demo credentials in a production build.
// They stay visible in local development (next dev), or on a demo deployment
// where NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS=true is explicitly set.
const SHOW_DEMO_CREDENTIALS =
  process.env.NODE_ENV !== "production" ||
  process.env.NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS === "true";

export default function LoginPage() {
  const router = useRouter(); const { refresh } = useSession();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) { event.preventDefault(); setBusy(true); setError(""); try { await api("/api/auth/login", { method: "POST", body: { email, password } }); await refresh(); router.push("/dashboard"); } catch (e) { setError(e instanceof ClientApiError ? e.message : "Could not sign in."); } finally { setBusy(false); } }
  return <AuthShell eyebrow="Welcome back" title="Sign in to help." intro="Review matched requests, manage your donor availability, or coordinate a patient’s requirement." footer={<AuthFooter prompt="New to LifeBank?" href="/register" label="Create an account"/>}><form onSubmit={submit} className="space-y-5"><div><label className="label" htmlFor="email">Email address</label><input id="email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)}/></div><div><div className="flex justify-between"><label className="label" htmlFor="password">Password</label><Link href="/forgot-password" className="text-xs font-semibold text-[#a33334]">Forgot password?</Link></div><input id="password" className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)}/></div>{error && <p className="form-error" role="alert">{error}</p>}<button disabled={busy} className="btn-primary w-full">{busy ? "Signing in…" : "Sign in"}<ArrowRight className="h-4 w-4"/></button></form>{SHOW_DEMO_CREDENTIALS && <div className="mt-7 rounded-2xl border border-dashed border-[#cfbcb0] p-4 text-xs leading-6 text-[#77635b]"><strong className="text-[#493936]">Preview the seeded network</strong><br/>Donor/requester: demo@lifebank.local · DemoPass123!<br/>Administrator: admin@lifebank.local · AdminPass123!<button type="button" onClick={() => { setEmail("demo@lifebank.local"); setPassword("DemoPass123!"); }} className="mt-2 font-bold text-[#a33334] underline">Fill demo credentials</button></div>}</AuthShell>;
}
