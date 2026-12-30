"use client";

import Link from "next/link";
import { useState } from "react";
import type { StaticImageData } from "next/image";
import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";
import { ChevronRight, ShieldCheck } from "@/components/ui/icons";
import { MedicineCard } from "@/features/medicines/medicine-card";
import { useStore } from "@/store";
import { cx } from "@/lib/utils";
import { container } from "./container";

interface NeedTab {
  id: string;
  label: string;
  groups: string[];
  query: string;
  image: StaticImageData;
  title: string;
  desc: string;
}

const NEED_TABS: NeedTab[] = [
  {
    id: "pain-fever",
    label: "Giảm đau & Hạ sốt",
    groups: ["Giảm đau, hạ sốt", "Vitamin", "Mắt, mũi, họng"],
    query: "Paracetamol",
    image: images.cat_pain_fever,
    title: "Chăm sóc đau nhức & hạ sốt thông thường",
    desc: "Kiểm tra kỹ hoạt chất tránh dùng trùng paracetamol giữa các thuốc phối hợp và hỏi dược sĩ nếu sốt kéo dài.",
  },
  {
    id: "cold-allergy",
    label: "Cảm cúm & Dị ứng",
    groups: ["Cảm, sổ mũi", "Dị ứng", "Mắt, mũi, họng"],
    query: "Cetirizine",
    image: images.cat_allergy,
    title: "Theo dõi cảm lạnh, sổ mũi & dị ứng",
    desc: "Một số thuốc dị ứng và thuốc cảm có thể gây buồn ngủ; luôn trao đổi dược sĩ trước khi kết hợp nhiều loại.",
  },
  {
    id: "digestive",
    label: "Tiêu hóa & Bù nước",
    groups: ["Tiêu hóa", "Vitamin"],
    query: "Omeprazole",
    image: images.cat_digestive,
    title: "Hỗ trợ tiêu hóa & bù điện giải",
    desc: "Lưu ý pha Oresol đúng tỷ lệ ghi trên gói. Các thuốc dạ dày kê đơn chỉ đặt được khi có đơn bác sĩ đã duyệt.",
  },
  {
    id: "respiratory",
    label: "Hô hấp & Kê đơn",
    groups: ["Hô hấp", "Kháng sinh"],
    query: "Amoxicillin",
    image: images.cat_respiratory,
    title: "Nhóm thuốc hô hấp & kê đơn cần theo dõi",
    desc: "Kháng sinh và thuốc dự phòng hen bắt buộc có đơn bác sĩ còn hạn 5 ngày và chỉ giữ nhận tại quầy nhà thuốc.",
  },
];

/**
 * Kệ "Thuốc theo nhóm nhu cầu" với 4 tab kiểu thư mục (folder tab) liền mạch vào khung xanh ngọc đậm,
 * lấy cảm hứng từ bố cục "Bệnh theo mùa" trên trang chủ Long Châu.
 */
export function NeedTabsShelf() {
  const { visibleMedicines } = useStore();
  const [activeId, setActiveId] = useState(NEED_TABS[0].id);
  const current = NEED_TABS.find((t) => t.id === activeId) ?? NEED_TABS[0];

  const matched = visibleMedicines
    .filter((m) => current.groups.includes(m.group))
    .slice(0, 3);

  return (
    <section className="bg-transparent py-10 sm:py-14">
      <div className={container}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl leading-[1.3] font-bold tracking-tight text-pe-ink sm:text-[30px] sm:leading-[1.25]">Thuốc theo nhóm nhu cầu</h2>
          <Link
            href="/medicines"
            className="inline-flex items-center gap-0.5 text-sm font-semibold text-pe-teal hover:underline"
          >
            Xem tất cả <ChevronRight aria-hidden className="size-4" />
          </Link>
        </div>

        {/* 4 tab dạng thư mục nối liền vào khung panel */}
        <div
          role="tablist"
          aria-label="Chọn nhóm nhu cầu thuốc"
          className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {NEED_TABS.map((tab) => {
            const active = tab.id === current.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveId(tab.id)}
                className={cx(
                  "shrink-0 rounded-t-2xl px-5 py-3 text-sm font-bold whitespace-nowrap transition-colors",
                  active
                    ? "bg-pe-teal-dark text-white"
                    : "border border-b-0 border-pe-border bg-white text-pe-ink hover:bg-pe-teal-soft/60 hover:text-pe-teal",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Panel xanh ngọc đậm liền khối */}
        <div
          className={cx(
            "rounded-b-2xl rounded-tr-2xl bg-gradient-to-br from-pe-teal-dark to-pe-teal p-5 shadow-elevated sm:p-6",
            activeId !== NEED_TABS[0].id && "rounded-tl-2xl",
          )}
        >
          <div className="grid items-stretch gap-5 lg:grid-cols-[270px_minmax(0,1fr)]">
            {/* Thẻ giới thiệu nhóm thuốc bên trái */}
            <div className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-card">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-pe-surface">
                <SafeImage
                  src={current.image}
                  alt={current.title}
                  bleed
                  className="h-full w-full"
                  imgClassName="object-cover"
                  sizes="270px"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="text-base leading-snug font-bold text-pe-ink">{current.title}</h3>
                <p className="mt-2 flex-1 text-xs leading-5 text-pe-muted">{current.desc}</p>
                <p className="mt-3 flex items-start gap-1.5 rounded-field bg-pe-tint p-2.5 text-xs font-medium text-pe-teal-dark">
                  <ShieldCheck aria-hidden className="mt-0.5 size-3.5 shrink-0 text-pe-teal" />
                  <span>Thuốc kê đơn cần đơn bác sĩ còn hạn 5 ngày.</span>
                </p>
                <Link
                  href={`/medicines?q=${encodeURIComponent(current.query)}`}
                  className="btn btn-primary mt-4 h-10 w-full justify-center rounded-full text-sm font-bold"
                >
                  Khám phá nhóm này <ChevronRight aria-hidden className="size-4" />
                </Link>
              </div>
            </div>

            {/* Lưới 3 sản phẩm trắng bên phải */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {matched.map((med) => (
                <MedicineCard key={med.slug} med={med} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
