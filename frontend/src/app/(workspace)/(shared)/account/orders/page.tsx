import type { Metadata } from "next";
import { CustomerBranchGate } from "@/features/account/personal-shell";
import { Orders } from "@/features/orders/orders";

export const metadata: Metadata = { title: "Đơn hàng của tôi" };

export default function Page() {
  return (
    <CustomerBranchGate>
      <Orders />
    </CustomerBranchGate>
  );
}
