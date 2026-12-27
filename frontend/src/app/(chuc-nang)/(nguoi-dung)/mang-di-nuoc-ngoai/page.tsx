import type { Metadata } from "next";
import { Travel } from "@/features/travel/travel";

export const metadata: Metadata = { title: "Thuốc mang đi nước ngoài" };

export default function Page() {
  return <Travel />;
}
