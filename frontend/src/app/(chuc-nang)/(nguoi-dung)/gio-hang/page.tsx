import type { Metadata } from "next";
import { Cart } from "@/features/orders/cart";

export const metadata: Metadata = { title: "Giỏ hàng" };

export default function Page() {
  return <Cart />;
}
