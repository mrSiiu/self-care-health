"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { landingPath } from "@/config/nav";
import { useFocusTrap } from "@/lib/use-focus-trap";
import type { Role } from "@/types";
import { AuthPanel, type AuthModeTab } from "./auth-panel";

export const OPEN_AUTH_EVENT = "pharmacy:open-auth";

export function requestOpenAuth(mode: AuthModeTab = "login") {
  window.dispatchEvent(new CustomEvent<AuthModeTab>(OPEN_AUTH_EVENT, { detail: mode }));
}

export function AuthDrawer() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AuthModeTab>("login");
  const [openKey, setOpenKey] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();

  useFocusTrap(panelRef, open);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const requested = (e as CustomEvent<AuthModeTab | undefined>).detail;
      setMode(requested === "register" ? "register" : "login");
      setOpenKey((k) => k + 1);
      setOpen(true);
    };
    window.addEventListener(OPEN_AUTH_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_AUTH_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  if (!open) return null;

  function handleSuccess(role: Role) {
    close();
    if (role !== "customer" || pathname === "/login" || pathname === "/register") {
      router.push(landingPath(role, new URLSearchParams(window.location.search).get("next")));
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Đăng nhập hoặc đăng ký tài khoản"
      className="no-print fixed inset-0 z-50 flex justify-end"
    >
      <div
        aria-hidden
        onClick={close}
        className="absolute inset-0 bg-black/45 backdrop-blur-[1px]"
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        className="relative z-10 flex h-dvh w-full max-w-[430px] flex-col bg-white shadow-2xl focus:outline-none"
      >
        <AuthPanel
          key={openKey}
          initialMode={mode}
          variant="drawer"
          onClose={close}
          onSuccess={handleSuccess}
        />
      </div>
    </div>
  );
}
