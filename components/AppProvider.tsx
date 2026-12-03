"use client";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { liveClient, type ApiClient } from "@/lib/client";
import { DEV_USERS, type DevUser } from "@/lib/types";

type Ctx = { user: DevUser; setUser: (u: DevUser) => void; client: ApiClient };
const C = createContext<Ctx | null>(null);
export const useApp = () => { const c = useContext(C); if (!c) throw new Error("AppProvider missing"); return c; };

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<DevUser>("alice");
  useEffect(() => {
    try {
      const u = localStorage.getItem("gt.user");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore the saved identity after hydration
      if (u && (DEV_USERS as readonly string[]).includes(u)) setUserState(u as DevUser);
      localStorage.removeItem("gt.mode");
    } catch { /* storage unavailable */ }
  }, []);
  const value = useMemo(() => ({ user, client: liveClient, setUser: (u: DevUser) => {
    setUserState(u); try { localStorage.setItem("gt.user", u); } catch { /* storage unavailable */ }
  } }), [user]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
