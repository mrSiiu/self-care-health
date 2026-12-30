import type { Metadata } from "next";
import { PharmacistQueue } from "@/features/prescriptions/pharmacist-queue";

export const metadata: Metadata = { title: "Bàn làm việc dược sĩ" };

export default function Page() {
  return <PharmacistQueue />;
}
