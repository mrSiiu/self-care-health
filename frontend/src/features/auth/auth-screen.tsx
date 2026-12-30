"use client";

import { AuthPanel, type AuthModeTab } from "./auth-panel";

export function AuthScreen({ initialMode = "login" }: { initialMode?: AuthModeTab }) {
  return (
    <div className="mx-auto my-4 max-w-[460px] overflow-hidden rounded-2xl border border-pe-border bg-white shadow-elevated">
      <AuthPanel initialMode={initialMode} variant="page" />
    </div>
  );
}
