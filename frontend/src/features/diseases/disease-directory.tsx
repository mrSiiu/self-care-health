"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, Notice } from "@/components/ui";
import {
  ActivityIcon,
  Bot,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  X,
} from "./disease-icons";
import { requestOpenAssistant } from "@/features/assistant/assistant-widget";
import { requestOpenConsultation } from "@/features/consultation/consultation-widget";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { cx } from "@/lib/utils";
import {
  ALL_TOPICS,
  BODY_REGIONS,
  SPECIALTIES,
  countTopicsBySpecialty,
  getRegionLabel,
  getSpecialtyName,
  type BodyRegionId,
  type HealthTopic,
  type SpecialtyId,
} from "./disease-data";

const ITEMS_PER_PAGE = 8;

export function DiseaseDirectory() {
  const [regionId, setRegionId] = useState<BodyRegionId>("dau");
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState("");
  const [showAllSpecialties, setShowAllSpecialties] = useState(false);
  const [selectedSpecialty, setSelectedSpecialty] = useState<SpecialtyId | null>(null);
  const [activeTopic, setActiveTopic] = useState<HealthTopic | null>(null);

  const currentRegion = BODY_REGIONS.find((r) => r.id === regionId) ?? BODY_REGIONS[0];
  const totalPages = Math.max(1, Math.ceil(currentRegion.topics.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const pagedTopics = currentRegion.topics.slice(
    safePage * ITEMS_PER_PAGE,
    (safePage + 1) * ITEMS_PER_PAGE,
  );

  const visibleSpecialties = showAllSpecialties ? SPECIALTIES : SPECIALTIES.slice(0, 8);
  const specialtyTopics = useMemo(
    () =>
      selectedSpecialty ? ALL_TOPICS.filter((t) => t.specialtyId === selectedSpecialty) : [],
    [selectedSpecialty],
  );

  const trimmedQuery = query.trim().toLowerCase();
  const searchResults = useMemo(() => {
    if (!trimmedQuery) return [];
    return ALL_TOPICS.filter((topic) => {
      const regionName = getRegionLabel(topic.regionId).toLowerCase();
      const specName = getSpecialtyName(topic.specialtyId).toLowerCase();
      return (
        topic.name.toLowerCase().includes(trimmedQuery) ||
        topic.summary.toLowerCase().includes(trimmedQuery) ||
        regionName.includes(trimmedQuery) ||
        specName.includes(trimmedQuery)
      );
    });
  }, [trimmedQuery]);

  const dialogRef = useRef<HTMLDivElement>(null);

  useFocusTrap(dialogRef, activeTopic !== null);

  useEffect(() => {
    if (!activeTopic) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveTopic(null);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [activeTopic]);

  function selectRegion(next: BodyRegionId) {
    setRegionId(next);
    setPage(0);
  }

  return (
    <div className="space-y-10">
      {/* Breadcrumb + Tiêu đề trung tâm + Tìm kiếm nhanh */}
      <header className="space-y-4">
        <nav aria-label="Đường dẫn trang" className="flex flex-wrap items-center gap-1.5 text-sm text-pe-muted">
          <Link href="/" className="hover:text-pe-teal">
            Trang chủ
          </Link>
          <ChevronRight aria-hidden className="size-3.5 text-pe-subtle" />
          <span>Chuyên trang sức khỏe</span>
          <ChevronRight aria-hidden className="size-3.5 text-pe-subtle" />
          <span className="font-semibold text-pe-teal">Bệnh</span>
        </nav>

        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-[28px] leading-[1.25] font-bold tracking-[-0.25px] text-pe-ink sm:text-[32px] sm:leading-[1.22] lg:text-[36px]">
            Tìm hiểu về Bệnh
          </h1>
          <p className="mt-2 text-sm leading-6 text-pe-muted sm:text-base">
            Tra cứu nhanh các chủ đề sức khỏe thường gặp theo vùng cơ thể hoặc nhóm chuyên khoa. Thông tin
            mang tính tham khảo, không thay thế chẩn đoán bác sĩ.
          </p>

          <label className="relative mt-5 block">
            <span className="sr-only">Tìm kiếm chủ đề bệnh</span>
            <Search aria-hidden className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-pe-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo tên bệnh, vùng cơ thể hoặc chuyên khoa..."
              className="h-12 w-full rounded-full border border-pe-border bg-white pr-4 pl-12 text-sm text-pe-ink shadow-card placeholder:text-pe-subtle focus:border-pe-teal focus:outline-none sm:text-base"
            />
          </label>
        </div>
      </header>

      {/* Kết quả tìm kiếm tức thì */}
      {trimmedQuery && (
        <section className="rounded-2xl border border-pe-teal/30 bg-white p-5 shadow-card sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-pe-ink">
              Kết quả cho &ldquo;{query.trim()}&rdquo; ({searchResults.length})
            </h2>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="text-xs font-semibold text-pe-teal hover:underline"
            >
              Xóa tìm kiếm
            </button>
          </div>
          {searchResults.length > 0 ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {searchResults.map((topic) => (
                <button
                  key={topic.slug}
                  type="button"
                  onClick={() => setActiveTopic(topic)}
                  className="rounded-field border border-pe-border bg-pe-surface/60 p-3.5 text-left transition-colors hover:border-pe-teal hover:bg-pe-teal-soft/40"
                >
                  <p className="text-sm font-bold text-pe-ink">{topic.name}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-pe-muted">{topic.summary}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge tone="teal">{getRegionLabel(topic.regionId)}</Badge>
                    <Badge tone="gray">{getSpecialtyName(topic.specialtyId)}</Badge>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-sm text-pe-muted">
              Chưa thấy chủ đề khớp từ khóa này. Bạn có thể mở{" "}
              <button type="button" onClick={requestOpenAssistant} className="link">
                trợ lý hỏi đáp AI
              </button>{" "}
              hoặc trao đổi trực tiếp với dược sĩ.
            </p>
          )}
        </section>
      )}

      {/* PHẦN 1: CƠ THỂ NGƯỜI (3 cột giống Long Châu /diseases) */}
      <section aria-labelledby="co-the-nguoi-heading">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-pe-teal-soft text-pe-teal">
            <ActivityIcon aria-hidden className="size-4.5" />
          </span>
          <h2 id="co-the-nguoi-heading" className="text-xl font-bold text-pe-ink sm:text-2xl">
            Cơ thể người
          </h2>
        </div>

        <div className="overflow-hidden rounded-2xl border border-pe-border bg-white shadow-card lg:grid lg:grid-cols-[290px_190px_minmax(0,1fr)]">
          {/* Cột trái: Ảnh giải phẫu WebP + 7 điểm chọn tương tác */}
          <div className="flex flex-col items-center justify-center border-b border-pe-border bg-white p-5 lg:border-r lg:border-b-0">
            <div className="relative w-full max-w-[240px]">
              <SafeImage
                src={images.body_anatomy}
                alt="Sơ đồ minh họa các vùng cơ thể người"
                preload
                className="aspect-[5/7] w-full bg-white object-contain"
                sizes="240px"
              />
              {BODY_REGIONS.map((r) => {
                const active = r.id === regionId;
                return (
                  <button
                    key={r.id}
                    type="button"
                    aria-label={`Chọn vùng ${r.label}`}
                    aria-pressed={active}
                    onClick={() => selectRegion(r.id)}
                    style={{ left: `${r.hotspot.x}%`, top: `${r.hotspot.y}%` }}
                    className={cx(
                      "absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white transition-all",
                      active
                        ? "z-10 size-5 bg-pe-teal ring-4 ring-pe-teal/30"
                        : "size-3.5 bg-pe-teal/70 hover:scale-125 hover:bg-pe-teal",
                    )}
                  />
                );
              })}
            </div>
            <p className="mt-2 text-center text-xs text-pe-muted">
              *Hình ảnh chỉ mang tính chất tham khảo. Bấm vào các chấm xanh để chọn vùng cơ thể.
            </p>
          </div>

          {/* Cột giữa: Danh sách 7 vùng cơ thể */}
          <div
            role="tablist"
            aria-label="Chọn vùng cơ thể"
            className="flex gap-2 overflow-x-auto border-b border-pe-border bg-white p-3 lg:flex-col lg:gap-1 lg:overflow-visible lg:border-r lg:border-b-0 lg:p-3 lg:pr-0"
          >
            {BODY_REGIONS.map((r) => {
              const active = r.id === regionId;
              return (
                <button
                  key={r.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectRegion(r.id)}
                  className={cx(
                    "flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors lg:rounded-r-none",
                    active
                      ? "bg-pe-surface text-pe-teal"
                      : "text-pe-ink hover:bg-pe-teal-soft/50 hover:text-pe-teal",
                  )}
                >
                  <span
                    className={cx(
                      "grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold",
                      active ? "bg-pe-teal text-white" : "bg-pe-teal-soft text-pe-teal",
                    )}
                  >
                    {r.label[0]}
                  </span>
                  <span className="whitespace-nowrap">{r.label}</span>
                </button>
              );
            })}
          </div>

          {/* Cột phải: Danh sách chủ đề 2 cột + phân trang */}
          <div className="flex flex-col bg-pe-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-pe-border pb-4">
              <div>
                <h3 className="text-lg font-bold text-pe-ink">Vùng {currentRegion.label}</h3>
                <p className="mt-0.5 text-xs text-pe-muted">{currentRegion.shortDesc}</p>
              </div>
              <button
                type="button"
                onClick={requestOpenAssistant}
                className="inline-flex items-center gap-1.5 rounded-full border border-pe-teal/35 bg-white px-3.5 py-1.5 text-xs font-semibold text-pe-teal transition-colors hover:bg-pe-teal hover:text-white"
              >
                <Bot aria-hidden className="size-3.5" /> Hỏi trợ lý AI về vùng này
              </button>
            </div>

            <ul className="mt-2 grid flex-1 gap-x-6 sm:grid-cols-2">
              {pagedTopics.map((topic) => (
                <li key={topic.slug} className="border-b border-pe-border/80">
                  <button
                    type="button"
                    onClick={() => setActiveTopic(topic)}
                    className="flex w-full items-center justify-between gap-2 py-3.5 text-left text-sm font-medium text-pe-ink transition-colors hover:text-pe-teal"
                  >
                    <span>{topic.name}</span>
                    <ChevronRight aria-hidden className="size-4 shrink-0 text-pe-subtle" />
                  </button>
                </li>
              ))}
            </ul>

            {totalPages > 1 && (
              <div className="mt-5 flex items-center justify-center gap-2">
                <button
                  type="button"
                  aria-label="Trang trước"
                  disabled={safePage === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="grid size-8 place-items-center rounded-full border border-pe-border bg-white text-pe-ink hover:border-pe-teal disabled:opacity-40"
                >
                  <ChevronLeft aria-hidden className="size-4" />
                </button>
                {Array.from({ length: totalPages }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-current={idx === safePage ? "page" : undefined}
                    onClick={() => setPage(idx)}
                    className={cx(
                      "grid size-8 place-items-center rounded-full text-xs font-bold tabular-nums transition-colors",
                      idx === safePage
                        ? "bg-pe-teal text-white"
                        : "border border-pe-border bg-white text-pe-ink hover:border-pe-teal",
                    )}
                  >
                    {idx + 1}
                  </button>
                ))}
                <button
                  type="button"
                  aria-label="Trang sau"
                  disabled={safePage >= totalPages - 1}
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  className="grid size-8 place-items-center rounded-full border border-pe-border bg-white text-pe-ink hover:border-pe-teal disabled:opacity-40"
                >
                  <ChevronRight aria-hidden className="size-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* PHẦN 2: NHÓM BỆNH CHUYÊN KHOA (4 cột với ảnh tròn .webp) */}
      <section aria-labelledby="chuyen-khoa-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-pe-teal-soft text-pe-teal">
              <ShieldCheck aria-hidden className="size-4.5" />
            </span>
            <h2 id="chuyen-khoa-heading" className="text-xl font-bold text-pe-ink sm:text-2xl">
              Nhóm bệnh chuyên khoa
            </h2>
          </div>
          <span className="text-xs text-pe-muted">Bấm vào từng nhóm để xem các chủ đề tham khảo</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {visibleSpecialties.map((spec) => {
            const count = countTopicsBySpecialty(spec.id);
            const active = selectedSpecialty === spec.id;
            return (
              <button
                key={spec.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedSpecialty(active ? null : spec.id)}
                className={cx(
                  "flex flex-col items-center rounded-2xl border bg-white px-4 py-6 text-center shadow-card transition-colors",
                  active
                    ? "border-pe-teal ring-2 ring-pe-teal/20"
                    : "border-pe-border hover:border-pe-teal/60",
                )}
              >
                <SafeImage
                  src={spec.image}
                  alt={spec.name}
                  round
                  className="size-20 bg-white object-contain"
                  sizes="80px"
                />
                <h3 className="mt-3.5 text-base font-bold text-pe-ink">{spec.name}</h3>
                <p className="mt-1 text-xs font-medium text-pe-muted tabular-nums">
                  {count} chủ đề tham khảo
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={() => setShowAllSpecialties((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-pe-border bg-white px-5 py-2 text-sm font-semibold text-pe-teal shadow-card transition-colors hover:border-pe-teal hover:bg-pe-teal-soft"
          >
            <span>
              {showAllSpecialties
                ? "Thu gọn nhóm chuyên khoa"
                : `Xem thêm ${SPECIALTIES.length - 8} nhóm bệnh`}
            </span>
            <ChevronDown
              aria-hidden
              className={cx("size-4 transition-transform", showAllSpecialties && "rotate-180")}
            />
          </button>
        </div>

        {/* Panel danh sách chủ đề khi chọn một chuyên khoa */}
        {selectedSpecialty && (
          <div className="mt-6 rounded-2xl border border-pe-teal/35 bg-white p-5 shadow-card sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-pe-border pb-3">
              <div>
                <h3 className="text-lg font-bold text-pe-ink">
                  Chuyên khoa: {getSpecialtyName(selectedSpecialty)}
                </h3>
                <p className="text-xs text-pe-muted">
                  {SPECIALTIES.find((s) => s.id === selectedSpecialty)?.desc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSpecialty(null)}
                className="inline-flex items-center gap-1 rounded-full border border-pe-border px-3 py-1 text-xs font-semibold text-pe-ink hover:border-pe-teal hover:text-pe-teal"
              >
                <X aria-hidden className="size-3.5" /> Đóng bộ lọc
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {specialtyTopics.map((topic) => (
                <button
                  key={topic.slug}
                  type="button"
                  onClick={() => setActiveTopic(topic)}
                  className="rounded-field border border-pe-border bg-pe-surface/60 p-3.5 text-left transition-colors hover:border-pe-teal hover:bg-pe-teal-soft/40"
                >
                  <p className="text-sm font-bold text-pe-ink">{topic.name}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-pe-muted">{topic.summary}</p>
                  <span className="mt-2 inline-block text-xs font-semibold text-pe-teal">
                    Vùng {getRegionLabel(topic.regionId)} &rarr;
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Banner hướng dẫn an toàn & kết nối dược sĩ */}
      <section className="rounded-2xl bg-pe-teal-dark p-6 text-white sm:flex sm:items-center sm:justify-between sm:gap-8 sm:p-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-pe-teal-soft uppercase">
            Hỗ trợ an toàn
          </p>
          <h2 className="mt-1.5 text-xl font-bold text-white sm:text-2xl">
            Chưa rõ triệu chứng của bạn nên hỏi ai?
          </h2>
          <p className="mt-1.5 text-sm leading-6 text-white/85">
            Trợ lý AI hỗ trợ thu thập thông tin và tóm tắt chuyển tiếp khi bạn đồng ý. AI không chẩn đoán,
            không kê đơn hay đề xuất thuốc/liều.
          </p>
        </div>
        <div className="mt-5 flex flex-wrap gap-3 sm:mt-0 sm:shrink-0">
          <button
            type="button"
            onClick={requestOpenAssistant}
            className="btn h-11 rounded-full bg-white px-5 text-sm font-bold text-pe-teal-dark hover:bg-pe-teal-soft"
          >
            <Bot aria-hidden className="size-4" /> Mở trợ lý AI
          </button>
          <button
            type="button"
            onClick={requestOpenConsultation}
            className="btn h-11 rounded-full border border-white/40 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/20"
          >
            <Stethoscope aria-hidden className="size-4" /> Tư vấn dược sĩ
          </button>
        </div>
      </section>

      {/* Modal chi tiết chủ đề sức khỏe (chỉ tham khảo, không chẩn đoán) */}
      {activeTopic && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="topic-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            aria-hidden
            onClick={() => setActiveTopic(null)}
            className="absolute inset-0 bg-black/45 backdrop-blur-[1px]"
          />
          <div
            ref={dialogRef}
            tabIndex={-1}
            role="document"
            className="relative z-10 max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-pe-border bg-white p-6 shadow-2xl focus:outline-none"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="teal">Vùng {getRegionLabel(activeTopic.regionId)}</Badge>
                  <Badge tone="gray">{getSpecialtyName(activeTopic.specialtyId)}</Badge>
                </div>
                <h2 id="topic-dialog-title" className="mt-2.5 text-2xl font-bold text-pe-ink">
                  {activeTopic.name}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Đóng hộp thoại"
                onClick={() => setActiveTopic(null)}
                className="grid size-9 shrink-0 place-items-center rounded-full bg-pe-surface text-pe-ink hover:bg-pe-teal-soft hover:text-pe-teal"
              >
                <X aria-hidden className="size-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm leading-6">
              <div>
                <h3 className="font-bold text-pe-ink">Tổng quan tham khảo</h3>
                <p className="mt-1 text-pe-body">{activeTopic.summary}</p>
              </div>

              <Notice tone="amber" title="Dấu hiệu cần đi khám sớm">
                {activeTopic.whenToSeeDoctor}
              </Notice>

              <div className="rounded-field border border-pe-border bg-pe-surface p-4">
                <h3 className="font-bold text-pe-ink">Lưu ý khi trao đổi với dược sĩ</h3>
                <p className="mt-1 text-pe-muted">{activeTopic.pharmacistNote}</p>
              </div>

              <p className="flex items-start gap-2 text-xs text-pe-muted">
                <ShieldAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-pe-danger" />
                <span>
                  Thông tin mang tính tham khảo chung, không thay thế chẩn đoán của bác sĩ. Khi có dấu hiệu
                  khẩn cấp (khó thở, đau ngực, ngất...), gọi <strong>115</strong> ngay.
                </span>
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setActiveTopic(null);
                  requestOpenAssistant();
                }}
                className="btn btn-primary rounded-full px-5 text-sm"
              >
                <Bot aria-hidden className="size-4" /> Mở trợ lý hỏi đáp AI
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTopic(null);
                  requestOpenConsultation();
                }}
                className="btn btn-outline rounded-full px-5 text-sm"
              >
                <Stethoscope aria-hidden className="size-4" /> Tư vấn dược sĩ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
