import type { Metadata } from "next";
import { AddressBookPanel } from "@/features/account/address-book-panel";

export const metadata: Metadata = { title: "Quản lý sổ địa chỉ" };

export default function Page() {
  return <AddressBookPanel />;
}
