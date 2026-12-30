"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { images } from "@/assets/images";
import { ChevronRight, LayoutDashboard } from "@/components/ui/icons";
import { useStore } from "@/store";
import { container } from "./container";

const GROUP_IMAGES: Record<string, StaticImageData> = {
  "Giảm đau, hạ sốt": images.cat_pain_fever,
  "Cảm, sổ mũi": images.cat_cold_flu,
  "Dị ứng": images.cat_allergy,
  "Tiêu hóa": images.cat_digestive,
  "Mắt, mũi, họng": images.cat_eye_nose,
  Vitamin: images.cat_vitamin,
  "Hô hấp": images.cat_respiratory,
  "Kháng sinh": images.cat_antibiotic,
};

interface CategoryTile {
  key: string;
  label: string;
  sub: string;
  href: string;
  image: StaticImageData;
  tag?: string;
  tagTone?: "teal" | "amber" | "coral";
}

/**
 * 6×2 "Danh mục nổi bật" grid using real WebP product packshots and live catalog counts.
 */
export function CategoryCarousel() {
  const { visibleMedicines } = useStore();

  const countsByGroup = new Map<string, number>();
  for (const m of visibleMedicines) {
    countsByGroup.set(m.group, (countsByGroup.get(m.group) ?? 0) + 1);
  }
  const otcCount = visibleMedicines.filter((m) => !m.rx).length;
  const rxCount = visibleMedicines.filter((m) => m.rx).length;

  const tiles: CategoryTile[] = [
    ...[...countsByGroup.entries()].map(([group, count]) => ({
      key: `group-${group}`,
      label: group,
      sub: `${count} sản phẩm`,
      href: `/medicines?category=${encodeURIComponent(group)}`,
      image: GROUP_IMAGES[group] ?? images.cat_otc,
    })),
    {
      key: "shortcut-otc",
      label: "Không kê đơn",
      sub: `${otcCount} sản phẩm`,
      href: "/medicines?type=otc",
      image: images.cat_otc,
      tag: "Phổ biến",
      tagTone: "teal",
    },
    {
      key: "shortcut-rx",
      label: "Thuốc kê đơn",
      sub: `${rxCount} sản phẩm`,
      href: "/medicines?type=rx",
      image: images.cat_rx,
      tag: "Kê đơn",
      tagTone: "amber",
    },
    {
      key: "shortcut-reg",
      label: "Tra số đăng ký",
      sub: "Đối chiếu DAV",
      href: "/registration-check",
      image: images.cat_reg_check,
    },
    {
      key: "shortcut-send-rx",
      label: "Gửi đơn thuốc",
      sub: "Dược sĩ duyệt",
      href: "/submit-prescription",
      image: images.landing_promo_rx,
      tag: "Duyệt nhanh",
      tagTone: "coral",
    },
  ];

  const tagCls = {
    teal: "bg-pe-teal text-white",
    amber: "bg-pe-amber text-white",
    coral: "bg-pe-danger text-white",
  };

  return (
    <section className="bg-transparent py-10 sm:py-12">
      <div className={container}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-full bg-pe-teal text-white">
              <LayoutDashboard aria-hidden className="size-4" />
            </span>
            <h2 className="text-2xl leading-[1.3] font-bold tracking-tight text-pe-ink sm:text-[30px] sm:leading-[1.25]">Danh mục nổi bật</h2>
          </div>
          <Link
            href="/medicines"
            className="inline-flex items-center gap-0.5 text-sm font-semibold text-pe-teal hover:underline"
          >
            Xem tất cả <ChevronRight aria-hidden className="size-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {tiles.map((tile) => (
            <Link
              key={tile.key}
              href={tile.href}
              className="group relative flex flex-col items-center rounded-2xl border border-pe-border bg-white p-4 pt-5 text-center shadow-card transition-all duration-200 hover:-translate-y-1 hover:border-pe-teal hover:shadow-elevated"
            >
              {tile.tag && tile.tagTone && (
                <span
                  className={`absolute top-2.5 right-2.5 rounded-full px-2 py-0.5 text-xs font-bold shadow-xs ${tagCls[tile.tagTone]}`}
                >
                  {tile.tag}
                </span>
              )}
              <span className="relative size-18 overflow-hidden rounded-2xl bg-gradient-to-b from-pe-teal-soft/50 to-pe-surface ring-1 ring-pe-border/70 transition-all duration-200 group-hover:ring-pe-teal/40">
                <Image
                  src={tile.image}
                  alt=""
                  width={72}
                  height={72}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                />
              </span>
              <span className="mt-3 line-clamp-1 text-sm font-bold text-pe-ink group-hover:text-pe-teal">
                {tile.label}
              </span>
              <span className="mt-0.5 inline-flex items-center gap-0.5 text-xs text-pe-muted group-hover:text-pe-teal-dark">
                <span>{tile.sub}</span>
                <ChevronRight
                  aria-hidden
                  className="size-3 -translate-x-1 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100"
                />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
