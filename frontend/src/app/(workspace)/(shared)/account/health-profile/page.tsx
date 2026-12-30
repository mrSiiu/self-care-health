import type { Metadata } from "next";
import { HealthProfilePanel } from "@/features/account/health-profile-panel";
import { CustomerBranchGate } from "@/features/account/personal-shell";

export const metadata: Metadata = { title: "Hồ sơ sức khỏe & Chia sẻ" };

export default function Page() {
  return (
    <CustomerBranchGate>
      <HealthProfilePanel />
    </CustomerBranchGate>
  );
}
