"use client";

import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Pill,
  ShieldCheck,
  Sparkles,
} from "@/components/ui/icons";
import { requestOpenAssistant } from "@/features/assistant/assistant-widget";
import { container } from "./container";

const CHECK_CARDS = [
  {
    id: "ai-intake",
    title: "Hỏi đáp triệu chứng thích ứng (AI)",
    desc: "Tóm tắt diễn biến theo từng bước & chuyển dược sĩ khi bạn đồng ý.",
    icon: Bot,
    action: "assistant" as const,
  },
  {
    id: "cabinet-overlap",
    title: "Kiểm tra trùng hoạt chất tủ thuốc",
    desc: "Rà soát các thuốc đang dùng để tránh dùng trùng hoạt chất như paracetamol.",
    icon: Pill,
    href: "/cabinet",
  },
  {
    id: "reg-check",
    title: "Tra cứu số đăng ký lưu hành",
    desc: "Đối chiếu số đăng ký in trên vỏ hộp theo danh mục Cục Quản lý Dược (DAV).",
    icon: ShieldCheck,
    href: "/registration-check",
  },
];

/**
 * Khối "Kiểm tra & Hỏi đáp sức khỏe" lấy cảm hứng từ banner gradient 3 thẻ của Long Châu.
 * Giữ rõ giới hạn an toàn: AI chỉ thu thập thông tin & tóm tắt, không chẩn đoán hay kê đơn.
 */
export function HealthCheckBanner() {
  return (
    <section className="bg-transparent py-10 sm:py-12">
      <div className={container}>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-pe-teal-deep via-pe-teal-dark to-pe-teal p-6 text-white shadow-elevated sm:p-8">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-20 -right-16 size-64 rounded-full bg-white/10 blur-2xl"
          />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
                <Sparkles aria-hidden className="size-3.5 text-pe-teal-soft" />
                Hỗ trợ chuẩn bị thông tin
              </span>
              <h2 className="mt-3 text-2xl leading-[1.3] font-bold tracking-tight text-white sm:text-[30px] sm:leading-[1.25]">
                Kiểm tra &amp; Hỏi đáp sức khỏe
              </h2>
              <p className="mt-1.5 text-sm leading-6 text-white/85">
                Thu thập thông tin có cấu trúc trước khi gặp dược sĩ — trợ lý AI không chẩn đoán, không kê
                đơn và không tự thêm thuốc vào giỏ.
              </p>
            </div>
            <button
              type="button"
              onClick={requestOpenAssistant}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-white/45 bg-white/15 px-5 text-sm font-bold text-white backdrop-blur-xs transition-colors hover:bg-white hover:text-pe-teal-dark"
            >
              <Bot aria-hidden className="size-4.5" /> Mở trợ lý AI
            </button>
          </div>

          <div className="relative z-10 mt-6 grid gap-4 md:grid-cols-3">
            {CHECK_CARDS.map(({ id, title, desc, icon: Icon, href, action }) => (
              <div
                key={id}
                className="group flex items-start gap-4 rounded-2xl bg-white p-5 text-pe-ink shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-elevated"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-pe-teal-soft text-pe-teal transition-colors group-hover:bg-pe-teal group-hover:text-white">
                  <Icon aria-hidden className="size-5.5" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <h3 className="text-[15px] leading-snug font-bold text-pe-ink">{title}</h3>
                  <p className="mt-1 text-xs leading-5 text-pe-muted">{desc}</p>
                  {action === "assistant" ? (
                    <button
                      type="button"
                      onClick={requestOpenAssistant}
                      className="mt-3 inline-flex w-fit items-center gap-1 text-sm font-bold text-pe-teal hover:underline"
                    >
                      Bắt đầu <ArrowRight aria-hidden className="size-3.5" />
                    </button>
                  ) : (
                    <Link
                      href={href}
                      className="mt-3 inline-flex w-fit items-center gap-1 text-sm font-bold text-pe-teal hover:underline"
                    >
                      Bắt đầu <ArrowRight aria-hidden className="size-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
