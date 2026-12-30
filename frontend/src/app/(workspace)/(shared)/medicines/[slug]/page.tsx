import type { Metadata } from "next";
import { LiveMedicineDetail } from "@/features/medicines/live-medicine-detail";
import { MedicineDetail } from "@/features/medicines/medicine-detail";
import { MEDICINES, getMedicine } from "@/mocks";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => MEDICINES.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: getMedicine(slug)?.name ?? "Chi tiết thuốc" };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const med = getMedicine(slug);
  if (!med) return <LiveMedicineDetail slug={slug} />;
  return <MedicineDetail med={med} />;
}
