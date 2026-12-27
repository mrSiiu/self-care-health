import Link from "next/link";
import { Logo } from "./logo";

const LINKS = [
  ["/gui-don", "Gửi đơn thuốc"],
  ["/tra-cuu", "Tra cứu thuốc"],
  ["/tu-van", "Tư vấn dược sĩ"],
  ["/mang-di-nuoc-ngoai", "Thuốc mang đi nước ngoài"],
  ["/the-khan-cap", "Thẻ sức khỏe khẩn cấp"],
  ["/theo-doi", "Người thân và bác sĩ"],
];

export function SiteFooter() {
  return (
    <footer className="no-print bg-brand-teal text-white">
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
            {LINKS.map(([href, label]) => (
              <Link key={href} href={href} className="py-2 underline-offset-4 hover:underline">
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="mt-10 flex flex-wrap justify-between gap-x-8 gap-y-2 border-t border-white/25 pt-6">
          <p>© 2026 Trạm Thuốc Xa Nhà — Dữ liệu minh họa.</p>
          <p className="font-semibold">AI không thay thế bác sĩ, dược sĩ.</p>
        </div>
      </div>
    </footer>
  );
}
