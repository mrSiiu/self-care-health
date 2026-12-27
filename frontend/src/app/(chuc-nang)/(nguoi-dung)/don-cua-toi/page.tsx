import type { Metadata } from "next";
import { Orders } from "@/features/orders/orders";

export const metadata: Metadata = { title: "Đơn của tôi" };

export default function Page() {
  return <Orders />;
}
