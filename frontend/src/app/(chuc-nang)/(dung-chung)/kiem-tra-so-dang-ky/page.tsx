import type { Metadata } from "next";
import { RegCheck } from "@/features/medicines/reg-check";

export const metadata: Metadata = { title: "Kiểm tra số đăng ký" };

export default function Page() {
  return <RegCheck />;
}
