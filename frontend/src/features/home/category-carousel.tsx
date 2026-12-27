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
}

/**
 * Lưới 6×2 "Danh mục nổi bật" lấy cảm hứng từ bố cục Long Châu,
 * sử dụng ảnh chụp thuốc thật .webp và đếm số sản phẩm thực tế từ danh mục hiện có.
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
      href: `/tra-cuu?nhom=${encodeURIComponent(group)}`,
      image: GROUP_IMAGES[group] ?? images.cat_otc,
    })),
    {
      key: "shortcut-otc",
      label: "Không kê đơn",
      sub: `${otcCount} sản phẩm`,
      href: "/tra-cuu?loai=otc",
      image: images.cat_otc,
    },
    {
      key: "shortcut-rx",
      label: "Thuốc kê đơn",
      sub: `${rxCount} sản phẩm`,
      href: "/tra-cuu?loai=rx",
      image: images.cat_rx,
    },
    {
      key: "shortcut-reg",
      label: "Tra số đăng ký",
      sub: "Đối chiếu DAV",
      href: "/kiem-tra-so-dang-ky",
      image: images.cat_reg_check,
    },
    {
      key: "shortcut-send-rx",
      label: "Gửi đơn thuốc",
      sub: "Dược sĩ duyệt",
      href: "/gui-don",
      image: images.landing_promo_rx,
    },
  ];

  return (
    <section className="bg-pe-surface py-10 sm:py-12">
      <div className={container}>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-full bg-pe-teal text-white">
              <LayoutDashboard aria-hidden className="size-4" />
            </span>
            <h2 className="text-xl font-bold text-pe-ink sm:text-2xl">Danh mục nổi bật</h2>
          </div>
          <Link
            href="/tra-cuu"
            className="inline-flex items-center gap-0.5 text-sm font-semibold text-pe-teal hover:underline"
          >
            Xem tất cả <ChevronRight aria-hidden className="size-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {tiles.map((tile) => (
            <Link
              key={tile.key}
              href={tile.href}
              className="group flex flex-col items-center rounded-2xl border border-pe-border bg-white p-4 text-center shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-pe-teal hover:shadow-elevated"
            >
              <span className="relative size-16 overflow-hidden rounded-xl border border-pe-border/60 bg-pe-surface">
                <Image
                  src={tile.image}
                  alt=""
                  width={64}
                  height={64}
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                />
              </span>
              <span className="mt-3 line-clamp-1 text-sm font-bold text-pe-ink group-hover:text-pe-teal">
                {tile.label}
              </span>
              <span className="mt-0.5 text-xs text-pe-muted">{tile.sub}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
