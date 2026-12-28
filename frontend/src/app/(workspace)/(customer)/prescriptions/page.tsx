import type { Metadata } from "next";
import { Wallet } from "@/features/prescriptions/wallet";

export const metadata: Metadata = { title: "Ví đơn thuốc" };

export default function Page() {
  return <Wallet />;
}
