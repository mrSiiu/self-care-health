import type { Metadata } from "next";
import { CustomerBranchGate } from "@/features/account/personal-shell";
import { AddressBookPanel } from "@/features/account/address-book-panel";

export const metadata: Metadata = { title: "Quản lý sổ địa chỉ" };

export default function Page() {
  return (
    <CustomerBranchGate>
      <AddressBookPanel />
    </CustomerBranchGate>
  );
}
