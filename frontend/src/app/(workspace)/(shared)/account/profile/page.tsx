import type { Metadata } from "next";
import { PersonalInfoPanel } from "@/features/account/personal-info-panel";

export const metadata: Metadata = { title: "Thông tin cá nhân" };

export default function Page() {
  return <PersonalInfoPanel />;
}
