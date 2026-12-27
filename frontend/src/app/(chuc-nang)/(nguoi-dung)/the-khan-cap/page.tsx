import type { Metadata } from "next";
import { EmergencyCard } from "@/features/profile/emergency-card";

export const metadata: Metadata = { title: "Thẻ sức khỏe khẩn cấp" };

export default function Page() {
  return <EmergencyCard />;
}
