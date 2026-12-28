import type { Metadata } from "next";
import { MedicineSearch } from "@/features/medicines/medicine-search";

export const metadata: Metadata = { title: "Tra cứu thuốc" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; type?: string }>;
}) {
  const params = await searchParams;
  const initialKind = params.type === "otc" || params.type === "rx" ? params.type : "all";
  const initialQuery = typeof params.q === "string" ? params.q : "";
  const initialGroup = typeof params.category === "string" ? params.category : "";
  return (
    <MedicineSearch
      key={`${initialQuery}|${initialGroup}|${initialKind}`}
      initialQuery={initialQuery}
      initialGroup={initialGroup}
      initialKind={initialKind}
    />
  );
}
