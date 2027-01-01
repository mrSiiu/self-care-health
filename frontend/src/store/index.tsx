"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiGetCart, apiGetProfile, apiLogout, type BackendRole } from "@/lib/api-client";
import { useApiResource } from "@/lib/use-api-resource";
import { clearPrescriptionImages } from "@/lib/prescription-images";
import type { Account, Role } from "@/types";

const API_SESSION_KEY = "self-care-health/api-session";

export interface ApiUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  backendRole: BackendRole;
  verified: boolean;
}

export interface ApiSession {
  token: string;
  expiresAt: number;
  user: ApiUser;
}

const ROLE_MAP: Record<BackendRole, Role> = {
  NGUOI_DUNG: "customer",
  DUOC_SI: "pharmacist",
  BAC_SI: "doctor",
  ADMIN: "admin",
};

export function mapBackendRole(role: BackendRole): Role {
  return ROLE_MAP[role];
}

function restoreApiSession(raw: string | null): ApiSession | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<ApiSession>;
    if (
      typeof parsed.token !== "string" ||
      typeof parsed.expiresAt !== "number" ||
      !parsed.user ||
      typeof parsed.user.id !== "string" ||
      typeof parsed.user.role !== "string"
    ) {
      return null;
    }
    if (Date.now() >= parsed.expiresAt) return null;
    return parsed as ApiSession;
  } catch {
    return null;
  }
}

function useStoreValue() {
  const [session, setSession] = useState<ApiSession | null>(null);
  const [ready, setReady] = useState(false);
  const [toast, notify] = useState<string | null>(null);

  useEffect(() => {
    try {
      // Old prototype records include personal data. Do not restore them into an API session.
      for (const key of [
        "self-care-health/v4",
        "self-care-health/session",
        "tram-thuoc-xa-nha/v3",
        "tram-thuoc-xa-nha/v2",
        "tram-thuoc-xa-nha/phien",
      ]) {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      }
      void clearPrescriptionImages().catch(() => {});
      const restored = restoreApiSession(sessionStorage.getItem(API_SESSION_KEY));
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSession(restored);
    } catch {
      // Authentication remains available for the current tab when storage is blocked.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => notify(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const clearSession = useCallback(() => {
    setSession(null);
    try {
      sessionStorage.removeItem(API_SESSION_KEY);
    } catch {}
  }, []);

  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(clearSession, Math.max(0, session.expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [session, clearSession]);

  const signInApi = useCallback((next: ApiSession) => {
    setSession(next);
    try {
      sessionStorage.setItem(API_SESSION_KEY, JSON.stringify(next));
    } catch {}
    notify("Đã đăng nhập");
  }, []);

  const signOut = useCallback(() => {
    clearSession();
    if (session) void apiLogout(session.token).catch(() => {});
    notify("Đã đăng xuất");
  }, [clearSession, session]);

  const apiToken = session?.token ?? null;
  const apiUser = session?.user ?? null;
  const customerToken = apiUser?.role === "customer" ? apiToken : null;
  const loadProfile = useCallback(() => apiGetProfile(apiToken!), [apiToken]);
  const profile = useApiResource(apiToken ? loadProfile : null);
  const loadCart = useCallback(() => apiGetCart(customerToken!), [customerToken]);
  const cart = useApiResource(customerToken ? loadCart : null);
  const account: Account | null = apiUser
    ? {
        id: apiUser.id,
        email: profile.data?.email ?? apiUser.email,
        name: profile.data?.name ?? apiUser.name,
        role: apiUser.role,
        state: "active",
      }
    : null;

  return { ready, account, apiToken, apiUser, profile, cart, toast, notify, signInApi, signOut };
}

const Ctx = createContext<ReturnType<typeof useStoreValue> | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const value = useStoreValue();
  return (
    <Ctx.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="no-print pointer-events-none fixed inset-x-4 bottom-6 z-50 flex justify-center"
      >
        {value.toast && (
          <p className="rounded-field bg-pe-teal-dark px-5 py-3 font-medium text-white shadow-card">
            {value.toast}
          </p>
        )}
      </div>
    </Ctx.Provider>
  );
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore phải nằm trong StoreProvider");
  return v;
}
