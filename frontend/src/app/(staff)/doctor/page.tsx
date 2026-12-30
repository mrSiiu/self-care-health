import type { Metadata } from "next";
import { DoctorReports } from "@/features/care-circle/doctor-reports";

export const metadata: Metadata = { title: "Bàn làm việc bác sĩ" };

export default function Page() {
  return <DoctorReports />;
}
