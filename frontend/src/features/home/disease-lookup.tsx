"use client";

import Link from "next/link";
import { useState } from "react";
import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";
import {
  Check,
  ChevronRight,
  ClipboardCheck,
  Droplets,
  PackageCheck,
  Plus,
  ShieldCheck,
  Store,
  Thermometer,
  Wind,
} from "@/components/ui/icons";
import { requestOpenAssistant } from "@/features/assistant/assistant-widget";
import { cx } from "@/lib/utils";
import { container } from "./container";
import type { StaticImageData } from "next/image";

interface TopicCard {
  id: string;
  title: string;
  topics: string[];
  image?: StaticImageData;
  bannerBg?: string;
  icon?: React.ReactNode;
}

const AUDIENCE_CARDS: TopicCard[] = [
  {
    id: "men",
    title: "Bệnh nam giới",
    image: images.audience_men,
    topics: [
      "Loãng xương ở nam",
      "Đau nhức xương khớp",
      "Rối loạn giấc ngủ",
      "Tăng huyết áp",
    ],
  },
  {
    id: "women",
    title: "Bệnh nữ giới",
    image: images.audience_women,
    topics: [
      "Hội chứng tiền kinh nguyệt",
      "Thiếu máu thiếu sắt",
      "Đau nửa đầu",
      "Rối loạn tiền mãn kinh",
    ],
  },
  {
    id: "seniors",
    title: "Bệnh người lớn tuổi",
    image: images.audience_seniors,
    topics: [
      "Tăng huyết áp người cao tuổi",
      "Thoái hóa khớp",
      "Đái tháo đường",
      "Đục thủy tinh thể",
    ],
  },
  {
    id: "kids",
    title: "Bệnh trẻ em",
    image: images.audience_kids,
    topics: [
      "Sốt siêu vi & cảm cúm",
      "Viêm đường hô hấp trên",
      "Rối loạn tiêu hóa ở trẻ",
      "Dị ứng thời tiết",
    ],
  },
];

const SEASONAL_CARDS: TopicCard[] = [
  {
    id: "flu",
    title: "Cúm & cảm lạnh",
    bannerBg: "bg-gradient-to-br from-[#19b59d] via-[#7ae0cf] to-[#e3faf5]",
    topics: ["Cúm mùa", "Viêm họng cấp", "Viêm mũi dị ứng", "Ho kéo dài"],
    icon: (
      <span className="grid size-16 place-items-center rounded-2xl bg-white/90 text-pe-teal shadow-card">
        <Thermometer aria-hidden className="size-8" />
      </span>
    ),
  },
  {
    id: "dengue",
    title: "Sốt xuất huyết",
    bannerBg: "bg-gradient-to-br from-[#fb923c] via-[#fdba74] to-[#ffedd5]",
    topics: [
      "Dấu hiệu nhận biết sớm",
      "Theo dõi sốt tại nhà",
      "Dấu hiệu cần đi khám ngay",
      "Phòng muỗi đốt",
    ],
    icon: (
      <span className="grid size-16 place-items-center rounded-2xl bg-white/90 text-pe-amber shadow-card">
        <Droplets aria-hidden className="size-8" />
      </span>
    ),
  },
  {
    id: "respiratory",
    title: "Hô hấp giao mùa",
    bannerBg: "bg-gradient-to-br from-[#60a5fa] via-[#93c5fd] to-[#dbeafe]",
    topics: [
      "Ho khan kéo dài",
      "Viêm xoang dị ứng",
      "Khò khè, khó thở",
      "Chăm sóc mũi họng",
    ],
    icon: (
      <span className="grid size-16 place-items-center rounded-2xl bg-white/90 text-pe-teal-dark shadow-card">
        <Wind aria-hidden className="size-8" />
      </span>
    ),
  },
  {
    id: "digestive",
    title: "Tiêu hóa mùa nóng",
    bannerBg: "bg-gradient-to-br from-[#34d399] via-[#86efac] to-[#fef9c3]",
    topics: [
      "Tiêu chảy cấp",
      "Ngộ độc thực phẩm",
      "Trào ngược dạ dày",
      "Bù nước và điện giải",
    ],
    icon: (
      <span className="grid size-16 place-items-center rounded-2xl bg-white/90 text-pe-success shadow-card">
        <ShieldCheck aria-hidden className="size-8" />
      </span>
    ),
  },
];

const TRUST_ITEMS = [
  { icon: ShieldCheck, title: "Thuốc rõ nguồn gốc", sub: "đối chiếu danh mục DAV" },
  { icon: ClipboardCheck, title: "Dược sĩ duyệt đơn", sub: "kiểm tra trước khi đặt" },
  { icon: PackageCheck, title: "Giữ tồn theo lô", sub: "minh bạch giá tại backend" },
  { icon: Store, title: "Nhận quầy & giao tận nơi", sub: "đúng quy định kê đơn" },
];

export function DiseaseLookupSection() {
  const [tab, setTab] = useState<"audience" | "seasonal">("audience");
  const cards = tab === "audience" ? AUDIENCE_CARDS : SEASONAL_CARDS;

  return (
    <section className="border-y border-pe-border bg-pe-tint/50 py-12 sm:py-16">
      <div className={container}>
        {/* Header mục "Bệnh | Xem tất cả >" */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid size-8 place-items-center rounded-full bg-pe-teal text-white">
            <Plus aria-hidden className="size-4.5" />
          </span>
          <h2 className="text-2xl leading-[1.3] font-bold tracking-tight text-pe-ink sm:text-[30px] sm:leading-[1.25]">Bệnh</h2>
          <span aria-hidden className="h-4 w-px bg-pe-border-strong" />
          <Link
            href="/diseases"
            className="inline-flex items-center gap-0.5 text-sm font-semibold text-pe-teal hover:underline"
          >
            Xem tất cả <ChevronRight aria-hidden className="size-4" />
          </Link>
        </div>

        {/* Hai tab pill có dấu tick góc phải trên */}
        <div className="mt-4 flex flex-wrap gap-2.5" role="tablist" aria-label="Phân loại chủ đề bệnh">
          {(
            [
              ["audience", "Bệnh theo đối tượng"],
              ["seasonal", "Bệnh theo mùa"],
            ] as const
          ).map(([id, label]) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(id)}
                className={cx(
                  "relative overflow-hidden rounded-full border bg-white px-4 py-1.5 text-sm transition-colors",
                  active
                    ? "border-pe-teal font-semibold text-pe-teal shadow-card"
                    : "border-pe-border font-medium text-pe-ink hover:border-pe-teal/50",
                )}
              >
                {label}
                {active && (
                  <span
                    aria-hidden
                    className="absolute top-0 right-0 grid size-4 place-items-center rounded-bl-lg bg-pe-teal text-white"
                  >
                    <Check className="size-2.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Lưới 4 thẻ bệnh */}
        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => (
            <article
              key={card.id}
              className="flex flex-col rounded-2xl border border-pe-border bg-white p-5 shadow-card transition-colors hover:border-pe-teal/60"
            >
              {card.image ? (
                <div className="aspect-[3/2] overflow-hidden rounded-xl border border-pe-border/40">
                  <SafeImage
                    src={card.image}
                    alt={card.title}
                    className="h-full w-full object-cover"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  />
                </div>
              ) : (
                <div
                  className={cx(
                    "flex aspect-[3/2] items-center justify-center rounded-xl",
                    card.bannerBg,
                  )}
                >
                  {card.icon}
                </div>
              )}

              <h3 className="mt-4 text-sm font-bold tracking-wide text-pe-ink uppercase">
                {card.title}
              </h3>

              <ul className="mt-3 flex-1 space-y-2 text-sm text-pe-muted">
                {card.topics.map((topic) => (
                  <li key={topic} className="flex items-start gap-2">
                    <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-pe-subtle" />
                    <button
                      type="button"
                      onClick={requestOpenAssistant}
                      className="text-left leading-snug transition-colors hover:text-pe-teal hover:underline"
                    >
                      {topic}
                    </button>
                  </li>
                ))}
              </ul>

              <Link
                href="/diseases"
                className="mt-5 inline-flex items-center gap-0.5 text-sm font-semibold text-pe-teal hover:underline"
              >
                Tìm hiểu thêm <ChevronRight aria-hidden className="size-4" />
              </Link>
            </article>
          ))}
        </div>

        {/* Dải 4 cam kết ngang ở đáy */}
        <div className="mt-10 grid gap-6 border-t border-pe-border/80 pt-8 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST_ITEMS.map(({ icon: Icon, title, sub }) => (
            <div key={title} className="flex items-center gap-3.5">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-pe-teal shadow-card">
                <Icon aria-hidden className="size-5.5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-pe-ink">{title}</p>
                <p className="text-xs text-pe-muted">{sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
