"use client";

import Link from "next/link";
import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";
import {
  Bolt,
  ChevronRight,
  Clock,
  Info,
} from "@/components/ui/icons";
import { BuyButton } from "@/features/medicines/buy-button";
import { packshotForMedicine } from "@/features/medicines/packshot";
import { useStore } from "@/store";
import { money } from "@/lib/utils";

const DEMO_DISCOUNTS = [20, 15, 25, 18] as const;

export function OtcFlashSale() {
  const { visibleMedicines } = useStore();
  const deals = visibleMedicines.filter((m) => !m.rx).slice(0, 4);

  if (deals.length === 0) return null;

  return (
    <section aria-label="Ưu đãi giờ vàng" className="bg-transparent py-6 sm:py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* Top Wide Festive Flash-Sale Header Banner */}
        <div className="relative min-h-[120px] overflow-hidden rounded-t-3xl bg-pe-teal-deep shadow-elevated sm:min-h-[145px]">
          <SafeImage
            src={images.landing_flashsale_header}
            alt=""
            bleed
            className="absolute! inset-0 bg-pe-teal-deep"
            imgClassName="object-cover object-center"
            sizes="(max-width: 1280px) 100vw, 1280px"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-pe-teal-deep/45 via-pe-teal-deep/25 to-pe-teal-deep/45"
          />

          {/* Top-right view all link */}
          <div className="relative z-20 flex items-center justify-end gap-2 px-4 pt-3 sm:px-6">
            <Link
              href="/medicines?type=otc"
              className="inline-flex items-center gap-0.5 rounded-full bg-pe-teal-deep/65 px-3 py-1 text-xs font-bold text-white transition-colors hover:bg-pe-teal-deep"
            >
              Xem tất cả
              <ChevronRight aria-hidden className="size-3.5" />
            </Link>
          </div>

          {/* Centered bold display headline + coral CTA */}
          <div className="relative z-10 flex flex-col items-center justify-center gap-3 px-4 pt-1 pb-5 text-center sm:flex-row sm:gap-5 sm:pb-6">
            <div className="flex items-center gap-2.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-pe-amber-soft text-pe-amber shadow-card sm:size-11">
                <Bolt aria-hidden className="size-5.5" />
              </span>
              <h2 className="text-2xl leading-none font-bold tracking-tight text-white drop-shadow-md sm:text-4xl lg:text-[42px]">
                FLASHSALE <span className="text-pe-amber-soft">GIÁ TỐT</span>
              </h2>
            </div>

            <Link
              href="/medicines?type=otc"
              className="btn h-10 rounded-full bg-pe-coral px-6 text-sm font-bold text-white shadow-elevated transition-all hover:scale-[1.03] hover:bg-pe-danger sm:h-11 sm:px-7 sm:text-base"
            >
              Xem Ngay
            </Link>
          </div>
        </div>

        {/* Bottom 4-Card OTC Deal Shelf */}
        <div className="rounded-b-3xl border border-t-0 border-pe-border bg-gradient-to-b from-pe-teal-soft/55 to-white p-4 shadow-elevated sm:p-6">
          {/* Static schedule pill & notice */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 border-b border-pe-border/70 pb-3.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-pe-teal px-3.5 py-1 text-xs font-bold text-white shadow-xs">
              <Clock aria-hidden className="size-3.5" />
              Khung giờ vàng · 08:00 – 22:00
            </span>
            <p className="inline-flex items-center gap-1.5 text-xs text-pe-body">
              <Info aria-hidden className="size-3.5 shrink-0 text-pe-teal" />
              <span>
                Ưu đãi áp dụng cho sản phẩm không kê đơn; giá bán và tồn kho xác nhận tại quầy
                (chế độ demo).
              </span>
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {deals.map((m, idx) => {
              const pct = DEMO_DISCOUNTS[idx % DEMO_DISCOUNTS.length];
              const demoPrice = Math.round((m.price * (100 - pct)) / 100000) * 1000;

              return (
                <article
                  key={m.slug}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-pe-border bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-pe-teal hover:shadow-elevated"
                >
                  <div className="relative overflow-hidden bg-pe-surface">
                    <Link href={`/medicines/${m.slug}`} className="block">
                      <SafeImage
                        src={packshotForMedicine(m.group, m.rx, m.name)}
                        alt={m.name}
                        bleed
                        className="h-36 w-full bg-pe-surface"
                        imgClassName="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      />
                    </Link>

                    <span className="absolute top-2.5 left-2.5 rounded-full bg-pe-coral px-2.5 py-0.5 text-xs font-bold text-white shadow-xs">
                      -{pct}%
                    </span>
                    <span className="absolute top-2.5 right-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-bold text-pe-teal shadow-xs">
                      Không kê đơn
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <Link
                      href={`/medicines/${m.slug}`}
                      className="line-clamp-2 text-[15px] leading-[1.4] font-medium text-pe-ink transition-colors group-hover:text-pe-teal sm:text-base"
                    >
                      {m.name}
                    </Link>
                    <p className="mt-1 text-xs leading-[1.3] text-pe-muted">{m.pack}</p>

                    <div className="mt-2.5 flex items-baseline gap-2">
                      <span className="text-lg leading-[1.2] font-bold text-pe-coral tabular-nums sm:text-xl">
                        {money(demoPrice)}
                      </span>
                      <span className="text-xs text-pe-muted line-through tabular-nums">
                        {money(m.price)}
                      </span>
                    </div>

                    <span className="mt-2 mb-3.5 inline-flex w-fit items-center gap-1 rounded-full bg-pe-amber-soft px-2.5 py-0.5 text-xs leading-[1.3] font-medium text-pe-amber">
                      Sẵn hàng tại quầy
                    </span>

                    <BuyButton
                      med={m}
                      className="mt-auto min-h-11 w-full justify-center text-[15px] leading-[1.2] font-semibold"
                    />
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
