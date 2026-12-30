import type { Metadata } from "next";
import { AuthScreen } from "@/features/auth/auth-screen";

export const metadata: Metadata = { title: "Đăng ký tài khoản" };

export default function Page() {
  return <AuthScreen initialMode="register" />;
}
