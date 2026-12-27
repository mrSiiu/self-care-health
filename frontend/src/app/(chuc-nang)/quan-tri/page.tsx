import type { Metadata } from "next";
import { AdminAccounts } from "@/features/admin/accounts";

export const metadata: Metadata = { title: "Tài khoản và xác minh" };

export default function Page() {
  return <AdminAccounts />;
}
