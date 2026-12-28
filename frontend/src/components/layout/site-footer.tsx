"use client";

import Link from "next/link";
import { requestOpenConsultation } from "@/features/consultation/consultation-widget";
import { Logo } from "./logo";

const LINKS: Array<{ href: string | null; label: string }> = [
  { href: "/submit-prescription", label: "Gửi đơn thuốc" },
  { href: "/medicines", label: "Tra cứu thuốc" },
  { href: "/diseases", label: "Tìm hiểu về bệnh" },
  { href: null, label: "Tư vấn dược sĩ" },
  { href: "/travel", label: "Thuốc mang đi nước ngoài" },
  { href: "/emergency-card", label: "Thẻ sức khỏe khẩn cấp" },
  { href: "/care-circle", label: "Người thân và bác sĩ" },
];

export function SiteFooter() {
  return (
    <footer className="no-print bg-pe-teal-deep text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1fr_1.2fr]">
          <div>
            <Logo light />
            <p className="mt-4 max-w-sm text-white/90">
              Khi khó thở, đau ngực, ngất hoặc nghi uống quá liều, gọi 115 ngay. Đừng chờ phản hồi trên trang
              này.
            </p>
          </div>
          <nav aria-label="Liên kết cuối trang" className="grid gap-x-8 sm:grid-cols-2">
            {LINKS.map(({ href, label }) =>
              href ? (
                <Link key={href} href={href} className="py-2 underline-offset-4 hover:underline">
                  {label}
                </Link>
              ) : (
                <button
                  key={label}
                  type="button"
                  onClick={requestOpenConsultation}
                  className="py-2 text-left underline-offset-4 hover:underline"
                >
                  {label}
                </button>
              ),
            )}
          </nav>
        </div>
        <div className="mt-10 flex flex-wrap justify-between gap-x-8 gap-y-2 border-t border-white/25 pt-6 text-sm">
          <p>
            © 2026 Trạm Thuốc Xa Nhà — Dữ liệu minh họa.{" "}
            <a
              href="https://www.flaticon.com/uicons"
              target="_blank"
              rel="noreferrer"
              className="underline decoration-white/40 underline-offset-4 hover:decoration-white"
            >
              Uicons by Flaticon
            </a>
            {" · "}Ảnh thuốc minh họa từ{" "}
            <a
              href="https://commons.wikimedia.org/"
              target="_blank"
              rel="noreferrer"
              className="underline decoration-white/40 underline-offset-4 hover:decoration-white"
            >
              Wikimedia Commons
            </a>{" "}
            (CC BY-SA / CC0).
          </p>
          <p className="font-semibold">AI không thay thế bác sĩ, dược sĩ.</p>
        </div>
      </div>
    </footer>
  );
}
