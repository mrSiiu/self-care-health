"use client";

import { useState } from "react";
import { Badge } from "@/components/ui";
import { Bot, CheckCircle2, ShieldAlert, Sparkles } from "@/components/ui/icons";
import { requestOpenAssistant } from "@/features/assistant/assistant-widget";
import { cx } from "@/lib/utils";
import { container } from "./container";

const SCENARIOS = [
  {
    id: "cough",
    label: "Tôi bị ho khan 3 ngày nay",
    userMsg: "Tôi bị ho khan 3 ngày nay, chưa rõ có nên hỏi dược sĩ không.",
    followUp: "Bạn có kèm sốt, khó thở hoặc đau ngực không? Và bạn đang dùng thuốc nào khác không?",
    choices: ["Không sốt, không khó thở", "Có sốt nhẹ", "Có khó thở / đau ngực"],
    summary: [
      ["Chủ đề", "Thu thập triệu chứng hô hấp"],
      ["Diễn biến", "Ho khan, khởi phát 3 ngày"],
      ["Bước tiếp theo", "Chuyển bản tóm tắt cho dược sĩ khi bạn đồng ý"],
    ],
  },
  {
    id: "headache",
    label: "Đau đầu từ tối qua, hơi mệt",
    userMsg: "Mình bị đau đầu từ tối qua và thấy hơi mệt mỏi.",
    followUp: "Cơn đau bắt đầu đột ngột dữ dội hay tăng dần? Bạn có bị buồn nôn, sốt hoặc mờ mắt không?",
    choices: ["Đau âm ỉ tăng dần", "Đau đột ngột dữ dội", "Có sốt kèm cứng cổ"],
    summary: [
      ["Chủ đề", "Thu thập thông tin đau đầu"],
      ["Thời điểm", "Từ tối qua, kèm mệt mỏi"],
      ["Kiểm tra an toàn", "Đã rà soát dấu hiệu cần đi khám sớm"],
    ],
  },
  {
    id: "overlap",
    label: "Sợ trùng hoạt chất 2 thuốc",
    userMsg: "Mình đang có 2 hộp thuốc cảm khác tên, sợ bị trùng hoạt chất.",
    followUp: "Bạn có thể nhập tên hoạt chất in dưới tên thuốc trên cả 2 hộp hoặc mở Tủ thuốc để kiểm tra.",
    choices: ["Kiểm tra trong Tủ thuốc", "Gửi tóm tắt hỏi dược sĩ"],
    summary: [
      ["Chủ đề", "Rà soát nguy cơ trùng hoạt chất"],
      ["Khuyến nghị", "Không dùng chung trước khi dược sĩ đối chiếu"],
      ["Hành động", "Liên kết sang Tủ thuốc hoặc hỏi dược sĩ"],
    ],
  },
];

export function LandingAiPreview() {
  const [selectedId, setSelectedId] = useState(SCENARIOS[0].id);
  const scenario = SCENARIOS.find((s) => s.id === selectedId) ?? SCENARIOS[0];

  return (
    <section className="border-y border-pe-border bg-pe-teal-dark py-14 text-white sm:py-20">
      <div className={cx(container, "grid items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14")}>
        {/* Cột trái: Giới thiệu + chọn kịch bản */}
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
            <Sparkles aria-hidden className="size-3.5" />
            Xem trước luồng hỏi đáp AI
          </span>
          <h2 className="mt-4 text-2xl leading-tight font-bold text-white sm:text-4xl">
            Hỏi đáp có cấu trúc trước khi gặp dược sĩ
          </h2>
          <p className="mt-3 text-sm leading-6 text-white/85 sm:text-base">
            Chọn một tình huống mẫu bên dưới để xem cách trợ lý hỏi thêm đúng trọng tâm và dựng bản tóm tắt
            gọn gàng. AI không chẩn đoán và không tự gợi ý thuốc hay liều dùng.
          </p>

          <div className="mt-6 flex flex-col gap-2.5" role="group" aria-label="Chọn tình huống hỏi đáp mẫu">
            {SCENARIOS.map((s) => {
              const active = s.id === scenario.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedId(s.id)}
                  className={cx(
                    "flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors",
                    active
                      ? "border-white bg-white text-pe-teal-dark"
                      : "border-white/20 bg-white/10 text-white hover:bg-white/20",
                  )}
                >
                  <span>&ldquo;{s.label}&rdquo;</span>
                  {active && <CheckCircle2 aria-hidden className="size-4.5 shrink-0 text-pe-teal" />}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={requestOpenAssistant}
            className="btn mt-6 h-11 rounded-full bg-white px-6 text-sm font-bold text-pe-teal-dark hover:bg-pe-teal-soft"
          >
            <Bot aria-hidden className="size-4.5" /> Bắt đầu phiên hỏi đáp thật
          </button>
        </div>

        {/* Cột phải: Bản xem trước hội thoại */}
        <div className="rounded-2xl border border-white/15 bg-white p-5 text-pe-ink shadow-elevated sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-pe-border pb-3">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-full bg-pe-teal-soft text-pe-teal">
                <Bot aria-hidden className="size-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-pe-ink">Trợ lý hỏi đáp sức khỏe</p>
                <p className="text-[11px] text-pe-muted">Thu thập thông tin &amp; tóm tắt</p>
              </div>
            </div>
            <Badge tone="amber">Ví dụ minh họa</Badge>
          </div>

          <div className="mt-4 space-y-3 text-sm">
            {/* Tin nhắn người dùng */}
            <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-pe-teal px-4 py-2.5 text-white">
              {scenario.userMsg}
            </div>

            {/* Câu hỏi thích ứng */}
            <div className="max-w-[92%] rounded-2xl rounded-tl-sm border border-pe-border bg-pe-surface px-4 py-3 text-pe-ink">
              <p className="font-medium leading-6">{scenario.followUp}</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {scenario.choices.map((c) => (
                  <span
                    key={c}
                    className="rounded-full border border-pe-teal/35 bg-white px-2.5 py-1 text-xs font-semibold text-pe-teal"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>

            {/* Bản tóm tắt chuyển dược sĩ */}
            <div className="rounded-xl border border-pe-teal/25 bg-pe-teal-soft/50 p-3.5">
              <p className="text-xs font-bold tracking-wider text-pe-teal uppercase">
                Bản tóm tắt sẵn sàng chuyển dược sĩ
              </p>
              <dl className="mt-2 space-y-1.5 text-xs">
                {scenario.summary.map(([k, v]) => (
                  <div key={k} className="flex flex-wrap justify-between gap-2">
                    <dt className="text-pe-muted">{k}</dt>
                    <dd className="font-semibold text-pe-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <p className="mt-4 flex items-center gap-2 text-[11px] font-medium text-pe-muted">
            <ShieldAlert aria-hidden className="size-4 shrink-0 text-pe-danger" />
            Khi có dấu hiệu khẩn cấp (khó thở, đau ngực, ngất...), luôn ưu tiên gọi 115 ngay.
          </p>
        </div>
      </div>
    </section>
  );
}
