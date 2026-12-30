import type { Metadata } from "next";
import { CustomerBranchGate } from "@/features/account/personal-shell";
import { Refill } from "@/features/cabinet/refill";

export const metadata: Metadata = { title: "Lịch tái khám & sắp hết" };

export default function Page() {
  return (
    <CustomerBranchGate>
      <Refill />
    </CustomerBranchGate>
  );
}
