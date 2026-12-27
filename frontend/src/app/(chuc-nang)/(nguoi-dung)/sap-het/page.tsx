import type { Metadata } from "next";
import { Refill } from "@/features/cabinet/refill";

export const metadata: Metadata = { title: "Sắp hết và tái khám" };

export default function Page() {
  return <Refill />;
}
