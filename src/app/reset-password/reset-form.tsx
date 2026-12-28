"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { api, ClientApiError } from "@/lib/client-api";

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter(); const [password, setPassword] = useState(""); const [confirm, setConfirm] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) { event.preventDefault(); if (password !== confirm) { setError("Passwords do not match."); return; } setBusy(true); setError(""); try { await api("/api/auth/reset-password", { method: "POST", body: { token, password } }); router.push("/login"); } catch (e) { setError(e instanceof ClientApiError ? e.message : "Could not reset password."); } finally { setBusy(false); } }
  return <AuthShell eyebrow="Single-use recovery" title="Choose a new password." intro="This link expires after 30 minutes and cannot be reused. Resetting revokes every existing signed-in session."><form onSubmit={submit} className="space-y-5">{!token && <p className="form-error">The reset link is missing its token. Request a new link.</p>}<div><label className="label" htmlFor="new-password">New password</label><input id="new-password" className="input" type="password" autoComplete="new-password" required minLength={10} value={password} onChange={(e) => setPassword(e.target.value)}/><p className="mt-2 text-xs text-[#88756c]">10+ characters, uppercase, lowercase, and a number.</p></div><div><label className="label" htmlFor="confirm-password">Confirm new password</label><input id="confirm-password" className="input" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)}/></div>{error && <p className="form-error">{error}</p>}<button disabled={busy || !token} className="btn-primary w-full">{busy ? "Updating…" : "Update password"}</button></form></AuthShell>;
}
