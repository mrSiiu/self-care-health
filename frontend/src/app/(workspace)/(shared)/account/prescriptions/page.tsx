import type { Metadata } from "next";
import { CustomerBranchGate } from "@/features/account/personal-shell";
import { Wallet } from "@/features/prescriptions/wallet";

export const metadata: Metadata = { title: "Đơn thuốc của tôi" };

export default function Page() {
  return (
    <CustomerBranchGate>
      <Wallet />
    </CustomerBranchGate>
  );
}
