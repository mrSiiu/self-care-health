import type { Metadata } from "next";
import { CustomerBranchGate } from "@/features/account/personal-shell";
import { Reminders } from "@/features/reminders/reminders";

export const metadata: Metadata = { title: "Lịch nhắc uống thuốc" };

export default function Page() {
  return (
    <CustomerBranchGate>
      <Reminders />
    </CustomerBranchGate>
  );
}
