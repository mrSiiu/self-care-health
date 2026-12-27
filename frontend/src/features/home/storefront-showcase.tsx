"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, Card, Notice, RxBadge } from "@/components/ui";
import {
  ChevronRight,
  Clock,
  MapPin,
  Sparkles,
} from "@/components/ui/icons";
import { MedicineCard } from "@/features/medicines/medicine-card";
import { packshotForMedicine } from "@/features/medicines/packshot";
import { apiListMedicines, type ApiMedicine } from "@/lib/api-client";
import { PHARMACIES } from "@/mocks";
import { useStore } from "@/store";
import { cx, money } from "@/lib/utils";
import { container } from "./container";
import { BRANCH_CHANGE_EVENT, dispatchBranchChange } from "./pharmacy-hub";

/**
 * Kệ "Thuốc nổi bật tại nhà thuốc" lấy cảm hứng từ khung Sản phẩm bán chạy của Long Châu:
 * - Huy hiệu viên thuốc nổi giữa mép trên khung xanh ngọc đậm
 * - Chuyển đổi giữa dữ liệu máy chủ (DAV) và dữ liệu mẫu theo chi nhánh
 * - Lưới 4 cột thẻ sản phẩm trắng rõ nét, tuân thủ đầy đủ quy tắc kê đơn L1/L2
 */
export function StorefrontShowcase() {
  const { visibleMedicines, authMode } = useStore();
  const [branchId, setBranchId] = useState(PHARMACIES[0].id);
  const [kind, setKind] = useState<"all" | "otc" | "rx">("all");
  const [source, setSource] = useState<"auto" | "api" | "demo">("auto");
  const useApi = source === "api" || (source === "auto" && authMode === "api");

  const [apiItems, setApiItems] = useState<ApiMedicine[]>([]);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    const onBranch = (e: Event) => {
      const next = (e as CustomEvent<string>).detail;
      if (next && PHARMACIES.some((p) => p.id === next)) setBranchId(next);
    };
    window.addEventListener(BRANCH_CHANGE_EVENT, onBranch);
    return () => window.removeEventListener(BRANCH_CHANGE_EVENT, onBranch);
  }, []);

  useEffect(() => {
    if (!useApi) return;
    let active = true;
    const timer = setTimeout(() => {
      setApiLoading(true);
      setApiError(null);
      apiListMedicines({
        prescription: kind === "all" ? undefined : kind === "rx",
        page: 0,
      })
        .then((res) => {
          if (active) setApiItems(res.items.slice(0, 8));
        })
        .catch((err: unknown) => {
          if (active) {
            setApiItems([]);
            setApiError(err instanceof Error ? err.message : "Chưa tải được danh mục máy chủ.");
          }
        })
        .finally(() => {
          if (active) setApiLoading(false);
        });
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [useApi, kind]);

  const activeBranch = PHARMACIES.find((p) => p.id === branchId) ?? PHARMACIES[0];
  const stocked = visibleMedicines
    .filter((m) => activeBranch.stock.includes(m.slug))
    .filter((m) => kind === "all" || m.rx === (kind === "rx"))
    .slice(0, 8);

  function selectBranch(id: string) {
    setBranchId(id);
    dispatchBranchChange(id);
  }

  return (
    <section className="bg-pe-surface py-10 sm:py-14">
      <div className={container}>
        <div className="relative pt-5">
          {/* Huy hiệu viên thuốc nổi giữa mép trên kiểu Long Châu */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex justify-center">
            <h2 className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#d9534f] to-[#e66a5e] px-6 py-2 text-base font-extrabold text-white shadow-elevated sm:text-lg">
              <Sparkles aria-hidden className="size-4.5" />
              Thuốc nổi bật tại nhà thuốc
            </h2>
          </div>

          <div className="overflow-hidden rounded-2xl bg-gradient-to-b from-[#084d49] via-[#0b6661] to-[#10847e] p-4 pt-9 shadow-elevated sm:p-6 sm:pt-10">
            {/* Hàng điều khiển 1: thông tin chi nhánh / nguồn + nút chuyển nguồn */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-white">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs sm:text-sm">
                <Badge tone={useApi ? "teal" : "amber"}>
                  {useApi ? "Kết nối API" : "Dữ liệu minh họa"}
                </Badge>
                {!useApi ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 text-white/90">
                      <MapPin aria-hidden className="size-4 text-pe-teal-soft" />
                      {activeBranch.address} ({activeBranch.distanceKm.toLocaleString("vi-VN")} km)
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-white/85">
                      <Clock aria-hidden className="size-4 text-pe-teal-soft" />
                      {activeBranch.hours}
                    </span>
                  </>
                ) : (
                  <span className="text-white/90">
                    Đối chiếu Cục Quản lý Dược – Bộ Y tế. Giá và tồn xác nhận khi đặt.
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex rounded-full bg-white/15 p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    aria-pressed={useApi}
                    onClick={() => setSource("api")}
                    className={cx(
                      "rounded-full px-3 py-1 transition-colors",
                      useApi ? "bg-white text-pe-teal-dark" : "text-white hover:bg-white/10",
                    )}
                  >
                    Máy chủ (DAV)
                  </button>
                  <button
                    type="button"
                    aria-pressed={!useApi}
                    onClick={() => setSource("demo")}
                    className={cx(
                      "rounded-full px-3 py-1 transition-colors",
                      !useApi ? "bg-white text-pe-teal-dark" : "text-white hover:bg-white/10",
                    )}
                  >
                    Dữ liệu mẫu
                  </button>
                </div>

                <Link
                  href="/tra-cuu"
                  className="inline-flex items-center gap-0.5 text-xs font-bold text-white hover:underline sm:text-sm"
                >
                  Xem tất cả <ChevronRight aria-hidden className="size-4" />
                </Link>
              </div>
            </div>

            {/* Hàng điều khiển 2: chip chi nhánh + bộ lọc Rx / OTC */}
            <div className="mt-4 mb-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4">
              {!useApi ? (
                <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn chi nhánh nhà thuốc">
                  {PHARMACIES.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={p.id === activeBranch.id}
                      onClick={() => selectBranch(p.id)}
                      className={cx(
                        "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm",
                        p.id === activeBranch.id
                          ? "bg-white text-pe-teal-dark shadow-card"
                          : "bg-white/15 text-white hover:bg-white/25",
                      )}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              ) : (
                <span className="text-xs font-medium text-white/85">
                  {apiLoading ? "Đang tải danh mục DAV..." : `Hiển thị ${apiItems.length} thuốc đầu tiên`}
                </span>
              )}

              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lọc loại thuốc">
                {(
                  [
                    ["all", "Tất cả"],
                    ["otc", "Không kê đơn"],
                    ["rx", "Thuốc kê đơn"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={kind === id}
                    onClick={() => setKind(id)}
                    className={cx(
                      "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                      kind === id
                        ? "bg-pe-teal-soft text-pe-teal-dark"
                        : "bg-white/10 text-white/90 hover:bg-white/20",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Lưới 4 cột thẻ sản phẩm trắng */}
            {useApi ? (
              apiError ? (
                <Notice tone="danger" title="Chưa kết nối được máy chủ DAV">
                  <p className="text-sm">{apiError}</p>
                  <button
                    type="button"
                    onClick={() => setSource("demo")}
                    className="btn btn-outline mt-3 min-h-9 rounded-full bg-white text-sm"
                  >
                    Xem dữ liệu mẫu thay thế
                  </button>
                </Notice>
              ) : apiItems.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {apiItems.map((med) => {
                    const unit = med.packageSize?.split(" ")[0]?.toLowerCase() || "hộp";
                    return (
                      <article
                        key={med.id}
                        className="group flex flex-col overflow-hidden rounded-2xl border border-pe-border bg-white p-3.5 shadow-card transition-all duration-200 hover:-translate-y-1 hover:border-pe-teal hover:shadow-elevated"
                      >
                        <Link
                          href={`/tra-cuu/${med.slug}`}
                          className="relative block aspect-[4/3] overflow-hidden rounded-xl border border-pe-border/60 bg-pe-surface"
                        >
                          <SafeImage
                            src={packshotForMedicine(
                              med.prescription ? "Thuốc kê đơn" : null,
                              med.prescription,
                              med.name,
                            )}
                            alt={`Ảnh minh họa cho ${med.name}`}
                            bleed
                            className="h-full w-full"
                            imgClassName="object-cover transition-transform duration-300 group-hover:scale-[1.06]"
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          />
                          <span className="absolute top-2 left-2">
                            <RxBadge rx={med.prescription} />
                          </span>
                        </Link>
                        <div className="mt-3.5 flex flex-1 flex-col">
                          <h3 className="line-clamp-2 min-h-[42px] text-[15px] leading-snug font-bold text-pe-ink">
                            <Link href={`/tra-cuu/${med.slug}`} className="hover:text-pe-teal hover:underline">
                              {med.name}
                            </Link>
                          </h3>
                          <p className="mt-2 text-xl font-extrabold text-pe-teal tabular-nums">
                            {money(Number(med.price))}
                            <span className="ml-1 text-xs font-medium text-pe-muted">/ {unit}</span>
                          </p>
                          <div className="mt-1.5 mb-3.5 flex flex-wrap items-center gap-1.5">
                            {med.packageSize && (
                              <span className="rounded-md bg-pe-surface px-2.5 py-0.5 text-xs font-medium text-pe-muted">
                                {med.packageSize}
                              </span>
                            )}
                            {med.registrationNumber && (
                              <span className="truncate text-[11px] text-pe-muted">
                                SĐK: {med.registrationNumber}
                              </span>
                            )}
                          </div>
                          <Link
                            href={`/tra-cuu/${med.slug}`}
                            className="btn btn-primary mt-auto min-h-10 w-full justify-center rounded-full text-sm font-bold"
                          >
                            Xem &amp; đặt thuốc
                          </Link>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <Card className="text-center text-pe-muted">
                  {apiLoading ? "Đang tải sản phẩm từ máy chủ..." : "Chưa có sản phẩm phù hợp bộ lọc."}
                </Card>
              )
            ) : stocked.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {stocked.map((med) => (
                  <MedicineCard key={med.slug} med={med} />
                ))}
              </div>
            ) : (
              <Card className="text-center text-pe-muted">
                Chi nhánh này chưa có sản phẩm phù hợp bộ lọc hiện tại. Hãy chọn chi nhánh khác hoặc xem toàn
                bộ danh mục.
              </Card>
            )}

            <div className="mt-6 flex justify-center">
              <Link
                href="/tra-cuu"
                className="inline-flex h-11 items-center gap-1.5 rounded-full bg-white px-7 text-sm font-bold text-pe-teal-dark shadow-card transition-colors hover:bg-pe-teal-soft"
              >
                Xem toàn bộ danh mục thuốc <ChevronRight aria-hidden className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
