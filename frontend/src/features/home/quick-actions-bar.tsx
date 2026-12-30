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
import { requestOpenConsultation } from "@/features/consultation/consultation-widget";
import { container } from "./container";

const ACTIONS = [
  {
    label: "Cần mua thuốc",
    sub: "Tìm & lọc danh mục",
    href: "/medicines",
    icon: Pill,
    tag: null,
  },
  {
    label: "Gửi đơn thuốc",
    sub: "Dược sĩ xem & duyệt",
    href: "/submit-prescription",
    icon: FileUp,
    tag: "Duyệt nhanh",
  },
  {
    label: "Tư vấn dược sĩ",
    sub: "Hỏi về cách dùng",
    href: null,
    onClick: requestOpenConsultation,
    icon: Stethoscope,
    tag: null,
  },
  {
    label: "Hỏi đáp AI",
    sub: "Tóm tắt chuyển tiếp",
    href: null,
    onClick: requestOpenAssistant,
    icon: Bot,
    tag: "Kiểu Ada",
  },
  {
    label: "Đơn của tôi",
    sub: "Theo dõi trạng thái",
    href: "/account/orders",
    icon: ClipboardCheck,
    tag: null,
  },
  {
    label: "Tra số đăng ký",
    sub: "Đối chiếu DAV",
    href: "/registration-check",
    icon: ShieldCheck,
    tag: null,
  },
] as const;

/** Quick-action strip: horizontal white floating cards when embedded inside Hero, or stacked standalone cards */
export function QuickActionsBar({ embedded = false }: { embedded?: boolean }) {
  if (embedded) {
    const embeddedCardCls =
      "group relative flex items-center gap-3 rounded-2xl bg-white px-3.5 py-3.5 text-left shadow-elevated transition-all duration-200 hover:-translate-y-0.5 hover:bg-pe-teal-soft/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

    return (
      <div aria-label="Thao tác nhanh" className="mt-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {ACTIONS.map((action) => {
            const { label, sub, href, icon: Icon, tag } = action;
            const onClick = "onClick" in action ? action.onClick : undefined;
            const inner = (
              <>
                {tag && (
                  <span className="absolute -top-2 right-2.5 rounded-full bg-pe-coral px-2 py-0.5 text-xs leading-none font-bold whitespace-nowrap text-white shadow-xs">
                    {tag}
                  </span>
                )}
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-pe-teal-soft to-pe-tint text-pe-teal ring-1 ring-pe-teal/15 transition-colors duration-200 group-hover:bg-pe-teal group-hover:from-pe-teal group-hover:to-pe-teal-dark group-hover:text-white">
                  <Icon aria-hidden className="size-4.5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-bold leading-snug text-pe-ink group-hover:text-pe-teal sm:text-[13px]">
                    {label}
                  </span>
                  <span className="block truncate text-xs leading-4 text-pe-muted">
                    {sub}
                  </span>
                </span>
              </>
            );

            return href ? (
              <Link key={label} href={href} className={embeddedCardCls}>
                {inner}
              </Link>
            ) : (
              <button
                key={label}
                type="button"
                onClick={onClick}
                className={embeddedCardCls}
              >
                {inner}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const cardCls =
    "group relative flex flex-col items-center rounded-2xl border border-pe-border bg-white px-3 py-4.5 text-center shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-pe-teal hover:bg-gradient-to-b hover:from-white hover:to-pe-teal-soft/35 hover:shadow-elevated";

  return (
    <section aria-label="Thao tác nhanh" className="bg-pe-surface py-6 sm:py-8">
      <div className={container}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {ACTIONS.map((action) => {
            const { label, sub, href, icon: Icon, tag } = action;
            const onClick = "onClick" in action ? action.onClick : undefined;
            const inner = (
              <>
                {tag && (
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-pe-teal px-2.5 py-0.5 text-xs font-bold whitespace-nowrap text-white shadow-xs">
                    {tag}
                  </span>
                )}
                <span className="grid size-13 place-items-center rounded-2xl bg-gradient-to-br from-pe-teal-soft to-pe-tint text-pe-teal ring-1 ring-pe-teal/15 transition-all duration-200 group-hover:bg-pe-teal group-hover:from-pe-teal group-hover:to-pe-teal-dark group-hover:text-white group-hover:shadow-card">
                  <Icon aria-hidden className="size-5.5" />
                </span>
                <span className="mt-3 text-sm font-bold text-pe-ink group-hover:text-pe-teal">
                  {label}
                </span>
                <span className="mt-0.5 text-xs text-pe-muted">{sub}</span>
              </>
            );

            return href ? (
              <Link key={label} href={href} className={cardCls}>
                {inner}
              </Link>
            ) : (
              <button key={label} type="button" onClick={onClick} className={cardCls}>
                {inner}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
