import type { Metadata } from "next";
import { PharmacistQueue } from "@/features/prescriptions/pharmacist-queue";

export const metadata: Metadata = { title: "Hàng chờ duyệt" };

export default function Page() {
  return <PharmacistQueue />;
}
