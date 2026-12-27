import type { Metadata } from "next";
import { Login } from "@/features/auth/login";

export const metadata: Metadata = { title: "Đăng nhập" };

export default function Page() {
  return <Login />;
}
