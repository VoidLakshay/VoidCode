"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/apiFetch";

export interface CurrentUser {
  id: string;
  name: string;
  userName: string;
  email: string;
  photoUrl: string | null;
  role: string;
}

interface AuthState {
  user: CurrentUser | null;
  solved: Set<string>;
  attempted: Set<string>;
  loading: boolean;
  reload: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return value;
}

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [solved, setSolved] = useState<Set<string>>(new Set());
  const [attempted, setAttempted] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      const res = await apiFetch("/api/me");

      if (!res.ok) {
        setUser(null);
        setSolved(new Set());
        setAttempted(new Set());
        return;
      }

      const data = await res.json();
      setUser(data.user);
      setSolved(new Set<string>(data.solved));
      setAttempted(new Set<string>(data.attempted));
    } catch {
      // Offline or server down: keep whatever we had.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Loading the session once on mount is the whole point of this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/signout", { method: "POST", credentials: "include" }).catch(() => {});
    setUser(null);
    setSolved(new Set());
    setAttempted(new Set());
    router.push("/");
    router.refresh();
  }, [router]);

  const value = useMemo(
    () => ({ user, solved, attempted, loading, reload, logout }),
    [user, solved, attempted, loading, reload, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
