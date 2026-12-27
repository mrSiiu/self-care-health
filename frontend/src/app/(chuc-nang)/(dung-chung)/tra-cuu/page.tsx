import type { Metadata } from "next";
import { MedicineSearch } from "@/features/medicines/medicine-search";

export const metadata: Metadata = { title: "Tra cứu thuốc" };

export default function Page() {
  return <MedicineSearch />;
}
