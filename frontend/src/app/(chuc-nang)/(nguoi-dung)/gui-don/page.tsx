import type { Metadata } from "next";
import { SendPrescription } from "@/features/prescriptions/send-prescription";

export const metadata: Metadata = { title: "Gửi đơn thuốc" };

export default function Page() {
  return <SendPrescription />;
}
