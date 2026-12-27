import type { Metadata } from "next";
import { AccountProfile } from "@/features/auth/account-profile";

export const metadata: Metadata = { title: "Thông tin cá nhân" };

export default function Page() {
  return <AccountProfile />;
}
