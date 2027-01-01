import { LiveMedicineDetail } from "@/features/medicines/live-medicine-detail";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <LiveMedicineDetail key={slug} slug={slug} />;
}
