import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MedicineDetail } from "@/features/medicines/medicine-detail";
import { MEDICINES, getMedicine } from "@/mocks";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => MEDICINES.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: getMedicine((await params).slug)?.name ?? "Không tìm thấy thuốc" };
}

export default async function Page({ params }: Props) {
  const med = getMedicine((await params).slug);
  if (!med) notFound();
  return <MedicineDetail med={med} />;
}
