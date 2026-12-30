"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight, MapPin } from "@/components/ui/icons";
import { PHARMACIES } from "@/mocks";
import { cx } from "@/lib/utils";
import { container } from "./container";
import { BRANCH_CHANGE_EVENT, dispatchBranchChange } from "./pharmacy-hub";

/**
 * Dải ngang toàn bề rộng giới thiệu hệ thống chi nhánh ngay phía trên footer,
 * lấy cảm hứng từ thanh hệ thống nhà thuốc trên trang chủ Long Châu.
 */
export function PharmacyNetworkBar() {
  const [branchId, setBranchId] = useState(PHARMACIES[0].id);

  useEffect(() => {
    const onBranch = (e: Event) => {
      const next = (e as CustomEvent<string>).detail;
      if (next && PHARMACIES.some((p) => p.id === next)) setBranchId(next);
    };
    window.addEventListener(BRANCH_CHANGE_EVENT, onBranch);
    return () => window.removeEventListener(BRANCH_CHANGE_EVENT, onBranch);
  }, []);

  return (
    <section aria-label="Hệ thống chi nhánh nhà thuốc" className="bg-pe-teal py-6 text-white">
      <div className={cx(container, "flex flex-wrap items-center justify-between gap-4")}>
        <div className="space-y-2.5">
          <p className="flex flex-wrap items-center gap-2 text-lg font-bold text-white sm:text-xl">
            <MapPin aria-hidden className="size-5.5 shrink-0 text-pe-teal-soft" />
            <span>
              Hệ thống {PHARMACIES.length} chi nhánh nhà thuốc Trạm Thuốc Xa Nhà
              <span className="ml-2 text-xs font-medium text-white/80">(dữ liệu mẫu)</span>
            </span>
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn nhanh chi nhánh">
            {PHARMACIES.map((p) => {
              const active = p.id === branchId;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setBranchId(p.id);
                    dispatchBranchChange(p.id);
                  }}
                  className={cx(
                    "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                    active
                      ? "bg-white text-pe-teal-dark"
                      : "bg-white/15 text-white hover:bg-white/25",
                  )}
                >
                  {p.name} ({p.distanceKm.toLocaleString("vi-VN")} km)
                </button>
              );
            })}
          </div>
        </div>

        <Link
          href="/medicines"
          className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-white px-6 text-sm font-bold text-pe-teal-dark shadow-card transition-colors hover:bg-pe-teal-soft"
        >
          Xem danh sách &amp; tồn kho <ChevronRight aria-hidden className="size-4" />
        </Link>
      </div>
    </section>
  );
}
