import type { Metadata } from "next";
import { DoctorReports } from "@/features/care-circle/doctor-reports";

export const metadata: Metadata = { title: "Phản ánh khi dùng thuốc" };

export default function Page() {
  return <DoctorReports />;
}
