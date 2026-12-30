"use client";

import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  Pill,
  ShieldCheck,
} from "@/components/ui/icons";
import { requestOpenAssistant } from "@/features/assistant/assistant-widget";
import { container } from "./container";

const TRUST_PILLARS = [
  {
    icon: Pill,
    value: "79+ thuốc",
    label: "Đối chiếu danh mục Cục Quản lý Dược – Bộ Y tế",
  },
  {
    icon: ShieldCheck,
    value: "2 luồng độc lập",
    label: "Trợ lý AI tách biệt khỏi giỏ hàng & checkout",
  },
  {
    icon: ClipboardCheck,
    value: "Dược sĩ duyệt 100%",
    label: "Quyền mua, giá và tồn kho kiểm tra tại backend",
  },
  {
    icon: Lock,
    value: "Lưu trữ riêng tư",
    label: "Ảnh đơn & hội thoại không đưa vào URL hay log",
  },
];

export function LandingPillars() {
  return (
    <section className="border-b border-pe-border bg-white py-12 sm:py-16">
      <div className={container}>
        {/* 4 trụ cột sự thật có thể kiểm chứng */}
        <div className="grid gap-4 rounded-2xl border border-pe-border bg-pe-surface/70 p-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {TRUST_PILLARS.map(({ icon: Icon, value, label }) => (
            <div key={value} className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-pe-teal shadow-card">
                <Icon aria-hidden className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="text-base font-bold text-pe-ink">{value}</p>
                <p className="mt-0.5 text-xs leading-4.5 text-pe-muted">{label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* So sánh 2 điểm vào độc lập */}
        <div className="mt-12 text-center">
          <h2 className="text-2xl leading-[1.3] font-bold tracking-tight text-pe-ink sm:text-[30px] sm:leading-[1.25]">
            Hai điểm vào độc lập — Một hành trình an toàn
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-pe-muted sm:text-base">
            Đã biết rõ thuốc cần mua thì đi thẳng vào danh mục. Chưa rõ nên hỏi gì thì bắt đầu từ trợ lý hỏi
            đáp để chuẩn bị tóm tắt cho dược sĩ.
          </p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {/* Cột 1: Nhà thuốc trực tuyến */}
          <article className="flex flex-col rounded-2xl border border-pe-border bg-white p-6 shadow-card sm:p-7">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex size-12 items-center justify-center rounded-xl bg-pe-teal-soft text-pe-teal">
                <Pill aria-hidden className="size-6" />
              </span>
              <span className="rounded-full bg-pe-surface px-3 py-1 text-xs font-semibold text-pe-muted">
                Mô hình PharmEasy / Long Châu
              </span>
            </div>
            <h3 className="mt-4 text-xl font-bold text-pe-ink">
              Đã biết cần mua gì? Vào Nhà thuốc trực tuyến
            </h3>
            <ul className="mt-4 flex-1 space-y-2.5 text-sm text-pe-body">
              {[
                "Tra cứu tên thuốc, hoạt chất, dạng bào chế và số đăng ký",
                "Tải ảnh đơn thuốc lên kho riêng tư, đối chiếu từng dòng",
                "Dược sĩ kiểm tra hạn đơn, số lượng và dị ứng trước khi duyệt",
                "Thuốc kê đơn giữ tại quầy · Thuốc không kê đơn giao tận nơi",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-pe-teal" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/medicines" className="btn btn-primary rounded-full px-5 text-sm">
                Tra cứu danh mục thuốc <ArrowRight aria-hidden className="size-4" />
              </Link>
              <Link href="/submit-prescription" className="btn btn-outline rounded-full px-5 text-sm">
                Gửi đơn thuốc
              </Link>
            </div>
          </article>

          {/* Cột 2: Trợ lý hỏi đáp AI kiểu Ada */}
          <article className="flex flex-col rounded-2xl border border-pe-teal/30 bg-gradient-to-br from-pe-teal-soft/60 via-white to-white p-6 shadow-card sm:p-7">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex size-12 items-center justify-center rounded-xl bg-pe-teal text-white">
                <Bot aria-hidden className="size-6" />
              </span>
              <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-pe-teal border border-pe-teal/20">
                Hỏi đáp thích ứng kiểu Ada
              </span>
            </div>
            <h3 className="mt-4 text-xl font-bold text-pe-ink">
              Chưa rõ nên làm gì? Mở Trợ lý hỏi đáp AI
            </h3>
            <ul className="mt-4 flex-1 space-y-2.5 text-sm text-pe-body">
              {[
                "Đặt câu hỏi tiếp theo dựa trên đúng dữ kiện bạn vừa trả lời",
                "Ưu tiên hướng dẫn gọi cấp cứu 115 khi phát hiện dấu hiệu nguy hiểm",
                "Tạo bản tóm tắt có cấu trúc để chuyển dược sĩ khi bạn đồng ý",
                "Không chẩn đoán bệnh, không kê đơn, không tự thêm thuốc vào giỏ",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-pe-teal" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <div className="mt-6">
              <button
                type="button"
                onClick={requestOpenAssistant}
                className="btn btn-teal rounded-full px-5 text-sm"
              >
                <Bot aria-hidden className="size-4" /> Mở trợ lý hỏi đáp AI
              </button>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
