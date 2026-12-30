import type { Metadata } from "next";
import { Cabinet } from "@/features/cabinet/cabinet";

export const metadata: Metadata = { title: "Tủ thuốc" };

export default function Page() {
  return <Cabinet />;
}
