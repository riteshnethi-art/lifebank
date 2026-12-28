"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AuthFooter, AuthShell } from "@/components/auth-shell";
import { api, ClientApiError } from "@/lib/client-api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState(""); const [message, setMessage] = useState(""); const [error, setError] = useState(""); const [token, setToken] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) { event.preventDefault(); setBusy(true); setError(""); try { const result = await api<{ message: string; developmentToken?: string }>("/api/auth/forgot-password", { method: "POST", body: { email } }); setMessage(result.message); setToken(result.developmentToken || ""); } catch (e) { setError(e instanceof ClientApiError ? e.message : "Could not request a reset."); } finally { setBusy(false); } }
  return <AuthShell eyebrow="Account recovery" title="Reset your password." intro="We will send a single-use, 30-minute reset link if the address is registered. The generic response prevents account discovery." footer={<AuthFooter prompt="Remembered it?" href="/login" label="Back to sign in"/>}><form onSubmit={submit} className="space-y-5"><div><label className="label" htmlFor="recovery-email">Registered email</label><input id="recovery-email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)}/></div>{error && <p className="form-error">{error}</p>}{message && <div className="form-success"><p>{message}</p>{token && <Link href={`/reset-password?token=${token}`} className="mt-3 inline-flex items-center gap-2 font-bold underline">Open local development reset link <ArrowRight className="h-4 w-4"/></Link>}</div>}<button disabled={busy} className="btn-primary w-full">{busy ? "Sending…" : "Send reset link"}<ArrowRight className="h-4 w-4"/></button></form></AuthShell>;
}
