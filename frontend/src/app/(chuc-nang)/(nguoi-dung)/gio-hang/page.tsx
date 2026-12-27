import type { Metadata } from "next";
import { Cart } from "@/features/orders/cart";

export const metadata: Metadata = { title: "Giỏ hàng" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ don?: string }>;
}) {
  const params = await searchParams;
  return <Cart initialPrescriptionId={typeof params.don === "string" ? params.don : ""} />;
}
