import type { Metadata } from "next";
import { CustomerBranchGate } from "@/features/account/personal-shell";
import { Cabinet } from "@/features/cabinet/cabinet";

export const metadata: Metadata = { title: "Tủ thuốc của tôi" };

export default function Page() {
  return (
    <CustomerBranchGate>
      <Cabinet />
    </CustomerBranchGate>
  );
}
