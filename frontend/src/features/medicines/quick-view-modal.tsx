"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, RxBadge } from "@/components/ui";
import {
  AlertTriangle,
  ArrowRight,
  Package,
  ShieldCheck,
  Store,
  X,
} from "@/components/ui/icons";
import { BuyButton } from "@/features/medicines/buy-button";
import { packshotForMedicine } from "@/features/medicines/packshot";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { money } from "@/lib/utils";
import type { Medicine } from "@/types";

export function QuickViewModal({ med, onClose }: { med: Medicine; onClose: () => void }) {
  const modalRef = useRef<HTMLDivElement>(null);
  useFocusTrap(modalRef, true);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const packshot = packshotForMedicine(med.group, med.rx, med.name);
  const unit = med.pack.split(" ")[0]?.toLowerCase() || "hộp";
  const unitPrice = med.packCount > 1 ? Math.round(med.price / med.packCount) : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Xem nhanh ${med.name}`}
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        aria-hidden
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
      />

      <div
        ref={modalRef}
        tabIndex={-1}
        className="relative z-10 grid max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl focus:outline-none md:grid-cols-[260px_minmax(0,1fr)]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng xem nhanh"
          className="absolute top-3 right-3 z-20 grid size-10 place-items-center rounded-full bg-white/95 text-pe-ink shadow-card transition-colors hover:bg-pe-teal-soft hover:text-pe-teal"
        >
          <X aria-hidden className="size-4.5" />
        </button>

        {/* Left column: packshot + metadata badges */}
        <div className="flex flex-col justify-between gap-4 border-b border-pe-border bg-gradient-to-b from-pe-surface to-white p-5 md:border-r md:border-b-0">
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-pe-border/70 bg-white">
            <SafeImage
              src={packshot}
              alt={`Ảnh minh họa cho ${med.name}`}
              bleed
              className="h-full w-full"
              imgClassName="object-cover"
              sizes="260px"
            />
            <span className="absolute top-2 left-2">
              <RxBadge rx={med.rx} />
            </span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone="gray">{med.form}</Badge>
              <Badge tone="tint">{med.group}</Badge>
            </div>
            <p className="inline-flex items-center gap-1.5 rounded-lg border border-pe-border bg-white px-2.5 py-1.5 font-medium text-pe-muted">
              <ShieldCheck aria-hidden className="size-4 shrink-0 text-pe-teal" />
              <span>
                SĐK: <strong className="text-pe-ink tabular-nums">{med.regNo}</strong>
              </span>
            </p>
          </div>
        </div>

        {/* Right column: pricing, ingredients, fulfillment, CTA */}
        <div className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="pr-8">
            <p className="text-xs font-semibold tracking-wide text-pe-teal uppercase">{med.group}</p>
            <h2 className="mt-1 text-xl leading-snug font-bold text-pe-ink">{med.name}</h2>
            <p className="mt-0.5 text-xs text-pe-muted">{med.maker}</p>
          </div>

          <div className="rounded-xl border border-pe-border bg-pe-surface/70 px-4 py-3">
            <p className="text-2xl font-bold text-pe-teal tabular-nums">
              {money(med.price)}
              <span className="ml-1 text-xs font-medium text-pe-muted">/ {unit}</span>
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-pe-muted">
              <span>{med.pack}</span>
              {unitPrice !== null && (
                <span>
                  · ≈ <strong className="text-pe-ink tabular-nums">{money(unitPrice)}</strong>/
                  {med.unit}
                </span>
              )}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-pe-ink">Hoạt chất</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {med.ingredients.map((ing) => (
                <Link
                  key={ing}
                  href={`/medicines?q=${encodeURIComponent(ing)}`}
                  onClick={onClose}
                  className="rounded-full border border-pe-teal/25 bg-pe-teal-soft px-2.5 py-0.5 text-xs font-semibold text-pe-teal-dark transition-colors hover:bg-pe-teal hover:text-white"
                >
                  {ing}
                </Link>
              ))}
            </div>
          </div>

          <p className="text-sm leading-6 text-pe-body">{med.uses}</p>

          {med.cautions.length > 0 && (
            <div className="space-y-1.5 rounded-xl border border-pe-amber/25 bg-pe-amber-soft/60 p-3 text-xs leading-5 text-pe-ink">
              <p className="flex items-center gap-1.5 font-bold text-pe-amber">
                <AlertTriangle aria-hidden className="size-3.5 shrink-0" />
                <span>Lưu ý nhanh</span>
              </p>
              <ul className="list-disc space-y-0.5 pl-4">
                {med.cautions.slice(0, 2).map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          <div
            className={
              med.rx
                ? "inline-flex items-center gap-2 rounded-lg bg-pe-amber-soft px-3 py-2 text-xs font-semibold text-pe-amber"
                : "inline-flex items-center gap-2 rounded-lg bg-pe-teal-soft px-3 py-2 text-xs font-semibold text-pe-teal-dark"
            }
          >
            {med.rx ? (
              <>
                <Store aria-hidden className="size-4 shrink-0" />
                <span>Chỉ giữ &amp; nhận tại quầy (đơn bác sĩ ≤ 5 ngày)</span>
              </>
            ) : (
              <>
                <Package aria-hidden className="size-4 shrink-0" />
                <span>Giao tận nơi hoặc nhận tại quầy sau khi duyệt</span>
              </>
            )}
          </div>

          <div className="mt-auto flex flex-wrap items-center gap-2.5 border-t border-pe-border pt-4">
            <BuyButton
              med={med}
              className="min-h-11 flex-1 justify-center rounded-full text-sm font-bold"
            />
            <Link
              href={`/medicines/${med.slug}`}
              onClick={onClose}
              className="btn btn-outline min-h-11 rounded-full px-4 text-sm font-semibold"
            >
              Xem chi tiết <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
