import type { Metadata, Viewport } from "next";
import { AssistantWidget } from "@/features/assistant/assistant-widget";
import { AuthDrawer } from "@/features/auth/auth-drawer";
import { CartDrawer } from "@/features/orders/cart-drawer";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { StoreProvider } from "@/store";
import "@flaticon/flaticon-uicons/css/solid/rounded.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Trạm Thuốc Xa Nhà", template: "%s | Trạm Thuốc Xa Nhà" },
  description:
    "Gửi đơn thuốc cho dược sĩ duyệt, nhắc giờ uống và quản lý tủ thuốc cho sinh viên, du học sinh, người đi làm xa nhà.",
};

export const viewport: Viewport = { themeColor: "#10847E" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" data-scroll-behavior="smooth">
      <body className="flex min-h-dvh flex-col">
        <a
          href="#noi-dung"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-field focus:bg-white focus:px-4 focus:py-2"
        >
          Đến nội dung chính
        </a>
        <StoreProvider>
          <SiteHeader />
          <main id="noi-dung" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <AssistantWidget />
          <AuthDrawer />
          <CartDrawer />
        </StoreProvider>
      </body>
    </html>
  );
}
