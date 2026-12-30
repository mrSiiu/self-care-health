import type { Metadata, Viewport } from "next";
import { StoreProvider } from "@/store";
import "@flaticon/flaticon-uicons/css/solid/rounded.css";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Trạm Thuốc Xa Nhà", template: "%s | Trạm Thuốc Xa Nhà" },
  description:
    "Gửi đơn thuốc cho dược sĩ duyệt, nhắc giờ uống và quản lý tủ thuốc cho sinh viên, du học sinh, người đi làm xa nhà.",
};

export const viewport: Viewport = { themeColor: "#1E3A8A" };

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
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
