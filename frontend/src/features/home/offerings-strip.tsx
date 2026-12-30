"use client";

import Link from "next/link";
import {
  Backpack,
  Bell,
  Bot,
  CalendarClock,
  FileUp,
  IdCard,
  Package,
  Pill,
  Stethoscope,
  type AppIcon,
} from "@/components/ui/icons";
import { requestOpenAssistant } from "@/features/assistant/assistant-widget";
import { requestOpenConsultation } from "@/features/consultation/consultation-widget";

interface Offering {
  label: string;
  icon: AppIcon;
  href?: string;
  onClick?: () => void;
  ribbon?: string;
}

const OFFERINGS: Offering[] = [
  { label: "Gửi đơn thuốc", icon: FileUp, href: "/submit-prescription", ribbon: "Dược sĩ duyệt" },
  { label: "Tra cứu thuốc", icon: Pill, href: "/medicines" },
  { label: "Tư vấn dược sĩ", icon: Stethoscope, onClick: requestOpenConsultation },
  { label: "Trợ lý hỏi đáp AI", icon: Bot, onClick: requestOpenAssistant, ribbon: "AI hỗ trợ" },
  { label: "Tủ thuốc", icon: Package, href: "/cabinet" },
  { label: "Lịch nhắc uống", icon: Bell, href: "/reminders", ribbon: "Đúng giờ" },
  { label: "Sắp hết thuốc", icon: CalendarClock, href: "/refills" },
  { label: "Thuốc mang đi", icon: Backpack, href: "/travel" },
  { label: "Thẻ khẩn cấp", icon: IdCard, href: "/emergency-card", ribbon: "Mã QR" },
];

/**
 * Dải 9 dịch vụ nổi bật theo bố cục "Discover our offerings" của PharmEasy.
 * Không dùng nhãn giảm giá ảo (BOGO / Upto 80% off); chỉ gắn nhãn chức năng thật theo AGENTS.md.
 */
export function OfferingsStrip() {
  return (
    <section className="border-b border-pe-border bg-white py-10 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <h2 className="text-2xl leading-[1.3] font-bold tracking-tight text-pe-ink sm:text-[30px] sm:leading-[1.25]">Khám phá dịch vụ của chúng tôi</h2>
        <ul className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-5 sm:gap-4 lg:grid-cols-9">
          {OFFERINGS.map(({ label, icon: Icon, href, onClick, ribbon }) => {
            const tile = (
              <>
                <span className="relative flex h-24 w-full items-center justify-center overflow-hidden rounded-card border border-pe-tint bg-gradient-to-b from-white via-white to-pe-tint/70 shadow-card transition-all group-hover:-translate-y-0.5 group-hover:border-pe-teal/50 group-hover:shadow-elevated">
                  {ribbon && (
                    <span className="absolute top-0 left-1/2 -translate-x-1/2 rounded-b-lg bg-gradient-to-r from-pe-amber-accent to-pe-coral px-2.5 py-0.5 text-xs leading-4 font-bold whitespace-nowrap text-white">
                      {ribbon}
                    </span>
                  )}
                  <span className="mt-2 grid size-12 place-items-center rounded-full bg-pe-teal-soft text-pe-teal transition-colors group-hover:bg-pe-teal group-hover:text-white">
                    <Icon aria-hidden className="size-6" />
                  </span>
                </span>
                <span className="mt-2.5 block text-center text-sm leading-snug font-semibold text-pe-ink group-hover:text-pe-teal">
                  {label}
                </span>
              </>
            );

            return (
              <li key={label}>
                {href ? (
                  <Link href={href} className="group flex flex-col items-center">
                    {tile}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={onClick}
                    className="group flex w-full flex-col items-center text-center"
                  >
                    {tile}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
