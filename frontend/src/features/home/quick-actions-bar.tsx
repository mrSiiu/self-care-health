"use client";

import Link from "next/link";
import {
  Bot,
  ClipboardCheck,
  FileUp,
  Pill,
  ShieldCheck,
  Stethoscope,
} from "@/components/ui/icons";
import { requestOpenAssistant } from "@/features/assistant/assistant-widget";
import { container } from "./container";

const ACTIONS = [
  {
    label: "Cần mua thuốc",
    sub: "Tìm & lọc danh mục",
    href: "/tra-cuu",
    icon: Pill,
  },
  {
    label: "Gửi đơn thuốc",
    sub: "Dược sĩ xem & duyệt",
    href: "/gui-don",
    icon: FileUp,
  },
  {
    label: "Tư vấn dược sĩ",
    sub: "Hỏi về cách dùng",
    href: "/tu-van",
    icon: Stethoscope,
  },
  {
    label: "Hỏi đáp AI",
    sub: "Tóm tắt chuyển tiếp",
    href: null,
    icon: Bot,
  },
  {
    label: "Đơn của tôi",
    sub: "Theo dõi trạng thái",
    href: "/don-cua-toi",
    icon: ClipboardCheck,
  },
  {
    label: "Tra số đăng ký",
    sub: "Đối chiếu DAV",
    href: "/kiem-tra-so-dang-ky",
    icon: ShieldCheck,
  },
] as const;

/** Dải 6 ô thao tác nhanh lấy cảm hứng từ hành trình nhà thuốc Long Châu, giữ bảng màu PharmEasy teal */
export function QuickActionsBar() {
  const cardCls =
    "group flex flex-col items-center rounded-card border border-pe-border bg-white px-3 py-4 text-center shadow-card transition-colors hover:border-pe-teal hover:bg-pe-teal-soft/40";

  return (
    <section aria-label="Thao tác nhanh" className="bg-pe-surface py-6 sm:py-8">
      <div className={container}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {ACTIONS.map(({ label, sub, href, icon: Icon }) =>
            href ? (
              <Link key={label} href={href} className={cardCls}>
                <span className="grid size-12 place-items-center rounded-full bg-pe-teal-soft text-pe-teal transition-colors group-hover:bg-pe-teal group-hover:text-white">
                  <Icon aria-hidden className="size-5.5" />
                </span>
                <span className="mt-3 text-sm font-bold text-pe-ink group-hover:text-pe-teal">
                  {label}
                </span>
                <span className="mt-0.5 text-xs text-pe-muted">{sub}</span>
              </Link>
            ) : (
              <button key={label} type="button" onClick={requestOpenAssistant} className={cardCls}>
                <span className="grid size-12 place-items-center rounded-full bg-pe-teal-soft text-pe-teal transition-colors group-hover:bg-pe-teal group-hover:text-white">
                  <Icon aria-hidden className="size-5.5" />
                </span>
                <span className="mt-3 text-sm font-bold text-pe-ink group-hover:text-pe-teal">
                  {label}
                </span>
                <span className="mt-0.5 text-xs text-pe-muted">{sub}</span>
              </button>
            ),
          )}
        </div>
      </div>
    </section>
  );
}
