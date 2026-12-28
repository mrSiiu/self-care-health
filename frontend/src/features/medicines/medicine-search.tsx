"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, Empty, Notice, RxBadge } from "@/components/ui";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
} from "@/components/ui/icons";
import { MedicineCard } from "@/features/medicines/medicine-card";
import { packshotForMedicine } from "@/features/medicines/packshot";
import { apiListMedicines, type ApiMedicinePage } from "@/lib/api-client";
import { cx, money, searchMedicines } from "@/lib/utils";
import { useStore } from "@/store";

type PriceRange = "all" | "under50" | "50to150" | "over150";
type SortMode = "default" | "price_asc" | "price_desc";
type FormFilter = "all" | "vien_nen" | "vien_nang" | "dung_dich" | "goi_bot";

const POPULAR_KEYWORDS = [
  "Paracetamol",
  "Amoxicillin",
  "Omeprazole",
  "Cetirizine",
  "Loratadine",
  "Ibuprofen",
  "Vitamin C",
  "Natri clorid",
];

const QUICK_CATEGORIES = [
  { label: "Giảm đau, hạ sốt", q: "Paracetamol", img: images.cat_pain_fever },
  { label: "Cảm cúm, sổ mũi", q: "Loratadine", img: images.cat_cold_flu },
  { label: "Tiêu hóa, dạ dày", q: "Omeprazole", img: images.cat_digestive },
  { label: "Dị ứng", q: "Cetirizine", img: images.cat_allergy },
  { label: "Kháng sinh", q: "Amoxicillin", img: images.cat_antibiotic },
  { label: "Mắt, mũi, họng", q: "Natri clorid", img: images.cat_eye_nose },
];

const PRICE_RANGES: { id: PriceRange; label: string }[] = [
  { id: "all", label: "Tất cả mức giá" },
  { id: "under50", label: "Dưới 50.000đ" },
  { id: "50to150", label: "50.000đ – 150.000đ" },
  { id: "over150", label: "Trên 150.000đ" },
];

const FORM_FILTERS: { id: FormFilter; label: string }[] = [
  { id: "all", label: "Tất cả dạng bào chế" },
  { id: "vien_nen", label: "Viên nén" },
  { id: "vien_nang", label: "Viên nang" },
  { id: "dung_dich", label: "Dung dịch / Siro" },
  { id: "goi_bot", label: "Gói / Bột" },
];

function matchPrice(price: number, range: PriceRange): boolean {
  if (range === "all") return true;
  if (range === "under50") return price < 50000;
  if (range === "50to150") return price >= 50000 && price <= 150000;
  return price > 150000;
}

function matchForm(form: string | null | undefined, filter: FormFilter): boolean {
  if (filter === "all") return true;
  const f = (form ?? "").toLowerCase();
  if (filter === "vien_nen") return f.includes("viên nén") || f.includes("nén");
  if (filter === "vien_nang") return f.includes("viên nang") || f.includes("nang");
  if (filter === "dung_dich") return f.includes("dung dịch") || f.includes("siro") || f.includes("nhỏ");
  return f.includes("gói") || f.includes("bột") || f.includes("cốm");
}

function FilterAccordion({
  title,
  defaultOpen = true,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-t border-pe-border pt-4 first:border-t-0 first:pt-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 text-left text-sm font-bold text-pe-ink hover:text-pe-teal"
      >
        <span>{title}</span>
        <ChevronDown
          aria-hidden
          className={cx("size-4 shrink-0 text-pe-muted transition-transform", open && "rotate-180")}
        />
      </button>
      {open && <div className="mt-3">{children}</div>}
    </div>
  );
}

export function MedicineSearch({
  initialQuery = "",
  initialGroup = "",
  initialKind = "all",
}: {
  initialQuery?: string;
  initialGroup?: string;
  initialKind?: "all" | "otc" | "rx";
}) {
  const { visibleMedicines, authMode } = useStore();
  const [source, setSource] = useState<"auto" | "api" | "demo">("auto");
  const useApi = source === "api" || (source === "auto" && authMode === "api");

  const [q, setQ] = useState(initialQuery);
  const [kind, setKind] = useState<"all" | "otc" | "rx">(initialKind);
  const [group, setGroup] = useState(initialGroup);
  const [priceRange, setPriceRange] = useState<PriceRange>("all");
  const [formFilter, setFormFilter] = useState<FormFilter>("all");
  const [sortMode, setSortMode] = useState<SortMode>("default");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Live API catalog state
  const [apiPage, setApiPage] = useState(0);
  const [apiData, setApiData] = useState<ApiMedicinePage | null>(null);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    if (!useApi) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      setApiLoading(true);
      setApiError(null);
      apiListMedicines({
        q: q.trim() || undefined,
        prescription: kind === "all" ? undefined : kind === "rx",
        page: apiPage,
      })
        .then((res) => {
          if (!cancelled) setApiData(res);
        })
        .catch((err: unknown) => {
          if (!cancelled) {
            setApiData(null);
            setApiError(err instanceof Error ? err.message : "Không tải được danh mục từ máy chủ.");
          }
        })
        .finally(() => {
          if (!cancelled) setApiLoading(false);
        });
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [useApi, q, kind, apiPage]);

  const groups = useMemo(() => [...new Set(visibleMedicines.map((m) => m.group))], [visibleMedicines]);

  const hasActiveFilters =
    q.trim() !== "" || kind !== "all" || group !== "" || priceRange !== "all" || formFilter !== "all";

  function resetFilters() {
    setQ("");
    setKind("all");
    setGroup("");
    setPriceRange("all");
    setFormFilter("all");
    setSortMode("default");
    setApiPage(0);
  }

  const demoList = useMemo(() => {
    const filtered = searchMedicines(q, visibleMedicines)
      .filter((m) => kind === "all" || m.rx === (kind === "rx"))
      .filter((m) => !group || m.group === group)
      .filter((m) => matchPrice(m.price, priceRange))
      .filter((m) => matchForm(m.form, formFilter));
    if (sortMode === "price_asc") return [...filtered].sort((a, b) => a.price - b.price);
    if (sortMode === "price_desc") return [...filtered].sort((a, b) => b.price - a.price);
    return filtered;
  }, [q, visibleMedicines, kind, group, priceRange, formFilter, sortMode]);

  const apiList = useMemo(() => {
    const items = (apiData?.items ?? [])
      .filter((m) => matchPrice(Number(m.price), priceRange))
      .filter((m) => matchForm(m.dosageForm, formFilter));
    if (sortMode === "price_asc") return [...items].sort((a, b) => Number(a.price) - Number(b.price));
    if (sortMode === "price_desc") return [...items].sort((a, b) => Number(b.price) - Number(a.price));
    return items;
  }, [apiData, priceRange, formFilter, sortMode]);

  const filterPanel = (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-pe-ink">Bộ lọc nâng cao</h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-pe-teal hover:underline"
          >
            Đặt lại
          </button>
        )}
      </div>

      <FilterAccordion title="Loại thuốc">
        <div className="space-y-2">
          {(
            [
              ["all", "Tất cả thuốc"],
              ["otc", "Không kê đơn"],
              ["rx", "Thuốc kê đơn"],
            ] as const
          ).map(([id, label]) => (
            <label
              key={id}
              className="flex cursor-pointer items-center gap-2.5 rounded-md px-1 py-1 text-sm text-pe-ink hover:bg-pe-surface"
            >
              <input
                type="radio"
                name="filter-rx"
                checked={kind === id}
                onChange={() => {
                  setKind(id);
                  setApiPage(0);
                }}
                className="size-4 accent-pe-teal"
              />
              <span className={cx(kind === id && "font-semibold text-pe-teal")}>{label}</span>
            </label>
          ))}
        </div>
      </FilterAccordion>

      <FilterAccordion title="Giá bán">
        <div className="grid gap-2">
          {PRICE_RANGES.map((r) => {
            const active = priceRange === r.id;
            return (
              <button
                key={r.id}
                type="button"
                aria-pressed={active}
                onClick={() => setPriceRange(r.id)}
                className={cx(
                  "rounded-field border px-3 py-2 text-left text-xs font-semibold transition-colors",
                  active
                    ? "border-pe-teal bg-pe-teal-soft text-pe-teal"
                    : "border-pe-border bg-white text-pe-ink hover:border-pe-teal/50",
                )}
              >
                {r.label}
              </button>
            );
          })}
        </div>
      </FilterAccordion>

      {useApi ? (
        <FilterAccordion title="Hoạt chất phổ biến (DAV)">
          <div className="flex flex-wrap gap-1.5">
            {POPULAR_KEYWORDS.map((kw) => {
              const active = q.trim().toLowerCase() === kw.toLowerCase();
              return (
                <button
                  key={kw}
                  type="button"
                  onClick={() => {
                    setQ(active ? "" : kw);
                    setApiPage(0);
                  }}
                  className={cx(
                    "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                    active
                      ? "border-pe-teal bg-pe-teal text-white"
                      : "border-pe-border bg-pe-surface text-pe-ink hover:border-pe-teal hover:text-pe-teal",
                  )}
                >
                  {kw}
                </button>
              );
            })}
          </div>
        </FilterAccordion>
      ) : (
        <FilterAccordion title="Nhóm thuốc">
          <div className="grid gap-1.5">
            <button
              type="button"
              onClick={() => setGroup("")}
              className={cx(
                "rounded-md px-2.5 py-1.5 text-left text-xs font-semibold transition-colors",
                !group ? "bg-pe-teal-soft text-pe-teal" : "text-pe-ink hover:bg-pe-surface",
              )}
            >
              Mọi nhóm
            </button>
            {groups.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGroup(group === g ? "" : g)}
                className={cx(
                  "rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition-colors",
                  group === g ? "bg-pe-teal-soft font-semibold text-pe-teal" : "text-pe-ink hover:bg-pe-surface",
                )}
              >
                {g}
              </button>
            ))}
          </div>
        </FilterAccordion>
      )}

      <FilterAccordion title="Dạng bào chế" defaultOpen={false}>
        <div className="space-y-1.5">
          {FORM_FILTERS.map((f) => (
            <label
              key={f.id}
              className="flex cursor-pointer items-center gap-2.5 rounded-md px-1 py-1 text-xs text-pe-ink hover:bg-pe-surface"
            >
              <input
                type="radio"
                name="filter-form"
                checked={formFilter === f.id}
                onChange={() => setFormFilter(f.id)}
                className="size-4 accent-pe-teal"
              />
              <span className={cx(formFilter === f.id && "font-semibold text-pe-teal")}>{f.label}</span>
            </label>
          ))}
        </div>
      </FilterAccordion>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Source Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <nav aria-label="Đường dẫn trang" className="mb-2 flex items-center gap-1.5 text-sm text-pe-muted">
            <Link href="/" className="hover:text-pe-teal">
              Trang chủ
            </Link>
            <ChevronRight aria-hidden className="size-3.5 text-pe-subtle" />
            <span className="font-semibold text-pe-teal">Tra cứu thuốc</span>
          </nav>
          <h1 className="text-2xl font-bold text-pe-ink sm:text-3xl">Danh mục &amp; Tra cứu thuốc</h1>
        </div>

        <div className="inline-flex rounded-full border border-pe-border bg-white p-1 shadow-card">
          <button
            type="button"
            aria-pressed={useApi}
            onClick={() => {
              setSource("api");
              setApiPage(0);
            }}
            className={cx(
              "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm",
              useApi ? "bg-pe-teal text-white" : "text-pe-muted hover:text-pe-ink",
            )}
          >
            Dữ liệu máy chủ (DAV)
          </button>
          <button
            type="button"
            aria-pressed={!useApi}
            onClick={() => setSource("demo")}
            className={cx(
              "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm",
              !useApi ? "bg-pe-amber-soft text-pe-amber" : "text-pe-muted hover:text-pe-ink",
            )}
          >
            Dữ liệu mẫu
          </button>
        </div>
      </div>

      {/* Dải 6 danh mục con chọn nhanh */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {QUICK_CATEGORIES.map((cat) => {
          const active = q.trim().toLowerCase() === cat.q.toLowerCase();
          return (
            <button
              key={cat.label}
              type="button"
              onClick={() => {
                setQ(active ? "" : cat.q);
                setGroup("");
                setApiPage(0);
              }}
              className={cx(
                "flex items-center gap-2.5 rounded-card border bg-white p-2.5 text-left shadow-card transition-colors",
                active ? "border-pe-teal bg-pe-teal-soft/50" : "border-pe-border hover:border-pe-teal",
              )}
            >
              <SafeImage
                src={cat.img}
                alt=""
                round
                className="size-10 shrink-0 border border-pe-border/60"
                imgClassName="object-cover"
                sizes="40px"
              />
              <span className="min-w-0 text-xs leading-4 font-semibold text-pe-ink">{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Nút mở bộ lọc trên mobile */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setMobileFiltersOpen((v) => !v)}
          aria-expanded={mobileFiltersOpen}
          className="btn btn-outline w-full justify-between rounded-field text-sm"
        >
          <span>Bộ lọc nâng cao{hasActiveFilters ? " (đang lọc)" : ""}</span>
          <ChevronDown
            aria-hidden
            className={cx("size-4 transition-transform", mobileFiltersOpen && "rotate-180")}
          />
        </button>
        {mobileFiltersOpen && (
          <div className="mt-3 rounded-card border border-pe-border bg-white p-4 shadow-card">
            {filterPanel}
          </div>
        )}
      </div>

      {/* Bố cục 2 cột: Bộ lọc trái + Lưới sản phẩm phải */}
      <div className="grid items-start gap-6 lg:grid-cols-[265px_minmax(0,1fr)]">
        <aside className="hidden rounded-card border border-pe-border bg-white p-5 shadow-card lg:sticky lg:top-32 lg:block">
          {filterPanel}
        </aside>

        <div className="min-w-0 space-y-4">
          {/* Thanh sắp xếp & đếm kết quả */}
          <div className="rounded-card border border-pe-border bg-white p-4 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-pe-ink">Danh sách thuốc</h2>
                <Badge tone={useApi ? "teal" : "amber"}>
                  {useApi ? "Kết nối API" : "Dữ liệu minh họa"}
                </Badge>
                <span aria-live="polite" className="text-xs text-pe-muted">
                  {useApi
                    ? apiLoading
                      ? "Đang tìm..."
                      : `${apiList.length} sản phẩm (trang ${apiPage + 1})`
                    : `${demoList.length} sản phẩm`}
                </span>
                {q.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      setQ("");
                      setApiPage(0);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-pe-teal/30 bg-pe-teal-soft px-2.5 py-0.5 text-xs font-semibold text-pe-teal hover:bg-pe-teal hover:text-white"
                  >
                    <span>Từ khóa: &ldquo;{q.trim()}&rdquo;</span>
                    <X aria-hidden className="size-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-pe-muted">Sắp xếp:</span>
                {(
                  [
                    ["default", "Mặc định"],
                    ["price_asc", "Giá thấp"],
                    ["price_desc", "Giá cao"],
                  ] as const
                ).map(([id, label]) => {
                  const active = sortMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSortMode(id)}
                      className={cx(
                        "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                        active
                          ? "border-pe-teal bg-pe-teal-soft text-pe-teal"
                          : "border-pe-border bg-white text-pe-ink hover:border-pe-teal/50",
                      )}
                    >
                      {active && <Check aria-hidden className="size-3" />}
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
            <p className="mt-2.5 text-xs text-pe-muted">
              Thuốc kê đơn chỉ đặt được khi có đơn bác sĩ đã được dược sĩ duyệt. Giá bán cuối cùng do backend
              xác nhận.
            </p>
          </div>

          {useApi ? (
            <div className="space-y-4">
              {apiError && (
                <Notice tone="danger" title="Không tải được danh mục máy chủ">
                  <p className="text-sm">{apiError}</p>
                  <button
                    type="button"
                    className="btn btn-outline mt-3 min-h-9 text-sm"
                    onClick={() => setSource("demo")}
                  >
                    Chuyển sang xem dữ liệu mẫu
                  </button>
                </Notice>
              )}

              {apiList.length > 0 ? (
                <>
                  <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
                    {apiList.map((med) => {
                      const packshot = packshotForMedicine(
                        med.prescription ? "Thuốc kê đơn" : null,
                        med.prescription,
                        med.name,
                      );
                      return (
                        <article
                          key={med.id}
                          className="group flex flex-col overflow-hidden rounded-card border border-pe-border bg-white p-3 shadow-card transition-colors hover:border-pe-teal sm:p-4"
                        >
                          <Link
                            href={`/medicines/${med.slug}`}
                            className="relative block aspect-[16/10] overflow-hidden rounded-xl border border-pe-border/60 bg-white"
                          >
                            <SafeImage
                              src={packshot}
                              alt={`Ảnh minh họa cho ${med.name}`}
                              bleed
                              className="h-full w-full"
                              imgClassName="object-cover transition-transform duration-200 group-hover:scale-[1.04]"
                              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                            />
                            <span className="absolute top-2 left-2">
                              <RxBadge rx={med.prescription} />
                            </span>
                          </Link>
                          <div className="mt-3 flex flex-1 flex-col">
                            <h3 className="line-clamp-2 min-h-[44px] text-[15px] leading-[1.4] font-medium text-pe-ink sm:text-base">
                              <Link href={`/medicines/${med.slug}`} className="hover:text-pe-teal hover:underline">
                                {med.name}
                              </Link>
                            </h3>
                            {med.prescription ? (
                              <p className="mt-1.5 text-sm leading-[1.3] font-semibold text-pe-amber">
                                Cần tư vấn dược sĩ
                              </p>
                            ) : (
                              <p className="mt-1.5 text-lg leading-[1.2] font-bold text-pe-ink tabular-nums sm:text-xl">
                                {money(Number(med.price))}
                              </p>
                            )}
                            <div className="mt-1.5 mb-3.5 flex flex-wrap items-center gap-1.5">
                              {med.packageSize && (
                                <span className="rounded-md bg-pe-surface px-2.5 py-0.5 text-xs leading-[1.3] font-medium text-pe-muted">
                                  {med.packageSize}
                                </span>
                              )}
                              {med.registrationNumber && (
                                <span className="truncate text-xs leading-[1.3] text-pe-muted">
                                  SĐK: {med.registrationNumber}
                                </span>
                              )}
                            </div>
                            <Link
                              href={med.prescription ? "/submit-prescription" : `/medicines/${med.slug}`}
                              className={cx(
                                "btn mt-auto min-h-11 w-full justify-center rounded-full text-[15px] leading-[1.2] font-semibold",
                                med.prescription ? "btn-prescription" : "btn-primary",
                              )}
                            >
                              {med.prescription ? "Gửi đơn thuốc" : "Chọn mua"}
                            </Link>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      disabled={apiPage === 0 || apiLoading}
                      onClick={() => setApiPage((p) => Math.max(0, p - 1))}
                      className="btn btn-outline min-h-10 rounded-full px-4 text-sm"
                    >
                      <ChevronLeft aria-hidden className="size-4" /> Trang trước
                    </button>
                    <span className="text-sm text-pe-muted tabular-nums">Trang {apiPage + 1}</span>
                    <button
                      type="button"
                      disabled={!apiData?.hasNext || apiLoading}
                      onClick={() => setApiPage((p) => p + 1)}
                      className="btn btn-outline min-h-10 rounded-full px-4 text-sm"
                    >
                      Trang sau <ChevronRight aria-hidden className="size-4" />
                    </button>
                  </div>
                </>
              ) : (
                !apiLoading &&
                !apiError && (
                  <Empty title="Chưa có thuốc phù hợp bộ lọc">
                    <p>Thử từ khóa khác hoặc bấm đặt lại bộ lọc.</p>
                    <button type="button" onClick={resetFilters} className="btn btn-outline mt-4 rounded-full">
                      Xóa bộ lọc
                    </button>
                  </Empty>
                )
              )}
            </div>
          ) : demoList.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {demoList.map((m) => (
                <MedicineCard key={m.slug} med={m} />
              ))}
            </div>
          ) : (
            <Empty title={`Không thấy thuốc nào khớp "${q || group}"`}>
              <p>Thử xóa bộ lọc, gõ tên hoạt chất in trên vỏ hộp, hoặc hỏi dược sĩ.</p>
              <button type="button" className="btn btn-outline mt-4 rounded-full" onClick={resetFilters}>
                Xóa bộ lọc
              </button>
            </Empty>
          )}
        </div>
      </div>
    </div>
  );
}
