"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client-api";
import type { DonorProfileDto, SessionUser } from "@/lib/types";

type SessionValue = { user: SessionUser | null; profile: DonorProfileDto | null; unread: number; loading: boolean; refresh: () => Promise<void>; signOut: () => Promise<void> };
const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [profile, setProfile] = useState<DonorProfileDto | null>(null);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const refresh = useCallback(async () => {
    try {
      const data = await api<{ user: SessionUser | null; donorProfile: DonorProfileDto | null; unreadNotifications: number }>("/api/auth/me");
      setUser(data.user); setProfile(data.donorProfile); setUnread(data.unreadNotifications);
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  const signOut = useCallback(async () => {
    await api("/api/auth/logout", { method: "POST" });
    setUser(null); setProfile(null); setUnread(0); router.push("/"); router.refresh();
  }, [router]);
  const value = useMemo(() => ({ user, profile, unread, loading, refresh, signOut }), [user, profile, unread, loading, refresh, signOut]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside SessionProvider");
  return value;
}
