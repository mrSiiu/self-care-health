"use client";

import Link from "next/link";
import { useState } from "react";
import { SafeImage } from "@/components/media/safe-image";
import { RxBadge } from "@/components/ui";
import { Eye, Package, Store } from "@/components/ui/icons";
import { packshotForMedicine } from "@/features/medicines/packshot";
import { useStore } from "@/store";
import { purchaseAction } from "@/store/rules";
import type { Medicine } from "@/types";
import { money } from "@/lib/utils";
import { BuyButton } from "./buy-button";
import { QuickViewModal } from "./quick-view-modal";

export function MedicineCard({ med }: { med: Medicine }) {
  const { state, account } = useStore();
  const [quickView, setQuickView] = useState(false);
  const packshot = packshotForMedicine(med.group, med.rx, med.name);
  const unit = med.pack.split(" ")[0]?.toLowerCase() || "hộp";
  const unitPrice = med.packCount > 1 ? Math.round(med.price / med.packCount) : null;
  const action = purchaseAction(state, med.slug, !!account);

  return (
    <>
      <article className="group flex flex-col overflow-hidden rounded-card border border-pe-border bg-white p-3 shadow-card transition-all duration-200 hover:-translate-y-1 hover:border-pe-teal hover:shadow-elevated sm:p-4">
        <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-pe-border/60 bg-white">
          <Link href={`/medicines/${med.slug}`} className="block h-full w-full">
            <SafeImage
              src={packshot}
              alt={`Ảnh minh họa cho ${med.name}`}
              bleed
              className="h-full w-full bg-white"
              imgClassName="object-cover transition-transform duration-300 group-hover:scale-[1.06]"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            />
          </Link>
          <span className="pointer-events-none absolute top-2 left-2">
            <RxBadge rx={med.rx} />
          </span>
          <span className="pointer-events-none absolute top-2 right-2 max-w-[52%] truncate rounded-full bg-white/95 px-2 py-0.5 text-xs font-medium text-pe-muted shadow-xs">
            {med.group}
          </span>
          <button
            type="button"
            onClick={() => setQuickView(true)}
            className="absolute bottom-2.5 left-1/2 inline-flex min-h-9 -translate-x-1/2 translate-y-1.5 items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-pe-teal-dark opacity-0 shadow-card backdrop-blur-xs transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 hover:bg-pe-teal hover:text-white focus:translate-y-0 focus:opacity-100"
          >
            <Eye aria-hidden className="size-3.5" />
            Xem nhanh
          </button>
        </div>

        <div className="mt-3 flex flex-1 flex-col">
          <h3 className="line-clamp-2 min-h-[44px] text-[15px] leading-[1.4] font-medium text-pe-ink sm:text-base">
            <Link href={`/medicines/${med.slug}`} className="hover:text-pe-teal hover:underline">
              {med.name}
            </Link>
          </h3>
          <p className="mt-1 truncate text-xs leading-[1.3] text-pe-muted">
            {med.ingredients.join(", ")}
          </p>

          {med.rx && action !== "PICKUP_AT_PHARMACY" ? (
            <p className="mt-2.5 text-sm leading-[1.3] font-semibold text-pe-amber">
              {action === "PRESCRIPTION_EXPIRED" ? "Đơn đã hết hạn" : "Cần tư vấn dược sĩ"}
            </p>
          ) : (
            <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
              <p className="text-lg leading-[1.2] font-bold text-pe-ink tabular-nums sm:text-xl">
                {money(med.price)}
                <span className="ml-1 text-xs font-medium text-pe-muted">/ {unit}</span>
              </p>
              {unitPrice !== null && (
                <span className="text-xs leading-[1.3] font-medium text-pe-muted tabular-nums">
                  ≈ {money(unitPrice)}/{med.unit}
                </span>
              )}
            </div>
          )}

          <div className="mt-2 mb-3.5 flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-pe-surface px-2 py-0.5 text-xs leading-[1.3] font-medium text-pe-muted">
              {med.pack}
            </span>
            {med.rx ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-pe-amber-soft px-2 py-0.5 text-xs leading-[1.3] font-medium text-pe-amber">
                <Store aria-hidden className="size-3" /> Nhận tại quầy
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md bg-pe-teal-soft px-2 py-0.5 text-xs leading-[1.3] font-medium text-pe-teal-dark">
                <Package aria-hidden className="size-3" /> Giao nhanh tận nơi
              </span>
            )}
          </div>

          {med.rx ? (
            action === "PICKUP_AT_PHARMACY" ? (
              <Link
                href={`/medicines/${med.slug}`}
                className="btn btn-primary mt-auto min-h-11 w-full justify-center rounded-full text-[15px] leading-[1.2] font-semibold"
              >
                Giữ tại nhà thuốc
              </Link>
            ) : action === "PRESCRIPTION_EXPIRED" ? (
              <Link
                href="/prescriptions"
                className="btn btn-outline mt-auto min-h-11 w-full justify-center rounded-full text-[15px] leading-[1.2] font-semibold"
              >
                Xem trạng thái đơn
              </Link>
            ) : (
              <Link
                href="/submit-prescription"
                className="btn btn-prescription mt-auto min-h-11 w-full justify-center rounded-full text-[15px] leading-[1.2] font-semibold"
              >
                Gửi đơn thuốc
              </Link>
            )
          ) : (
            <BuyButton
              med={med}
              className="mt-auto min-h-11 w-full justify-center rounded-full text-[15px] leading-[1.2] font-semibold"
            />
          )}
        </div>
      </article>

      {quickView && <QuickViewModal med={med} onClose={() => setQuickView(false)} />}
    </>
  );
}
