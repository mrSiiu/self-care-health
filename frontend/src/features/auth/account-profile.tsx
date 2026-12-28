"use client";

import { PersonalInfoPanel } from "@/features/account/personal-info-panel";
import { PersonalShell } from "@/features/account/personal-shell";

export function AccountProfile() {
  return (
    <PersonalShell>
      <PersonalInfoPanel />
    </PersonalShell>
  );
}
