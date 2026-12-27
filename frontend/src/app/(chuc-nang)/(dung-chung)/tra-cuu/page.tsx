import type { Metadata } from "next";
import { MedicineSearch } from "@/features/medicines/medicine-search";

export const metadata: Metadata = { title: "Tra cứu thuốc" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; nhom?: string; loai?: string }>;
}) {
  const params = await searchParams;
  const loai = params.loai === "otc" || params.loai === "rx" ? params.loai : "all";
  const initialQuery = typeof params.q === "string" ? params.q : "";
  const initialGroup = typeof params.nhom === "string" ? params.nhom : "";
  return (
    <MedicineSearch
      key={`${initialQuery}|${initialGroup}|${loai}`}
      initialQuery={initialQuery}
      initialGroup={initialGroup}
      initialKind={loai}
    />
  );
}
