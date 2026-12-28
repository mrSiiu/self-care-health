"use client";

import { Bot, FileUp, Search } from "@/components/ui/icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { RxBadge } from "@/components/ui";
import { requestOpenAssistant } from "@/features/assistant/assistant-widget";
import { PHARMACIES } from "@/mocks";
import { useStore } from "@/store";
import { money, searchMedicines } from "@/lib/utils";

export const BRANCH_CHANGE_EVENT = "pharmacy:branch-change";

export function dispatchBranchChange(branchId: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<string>(BRANCH_CHANGE_EVENT, { detail: branchId }));
  }
}

/**
 * Thẻ tìm kiếm nổi hai tầng theo bố cục PharmEasy:
 * - Tầng trên: thanh tìm kiếm lớn có đường nhấn xanh teal ở nửa trái đáy và gợi ý trực tiếp
 * - Tầng dưới: dải thao tác nhanh "Hoặc thực hiện nhanh qua" (Trợ lý hỏi đáp AI | Gửi đơn thuốc)
 */
export function PharmacyHub() {
  const { visibleMedicines } = useStore();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [branchId, setBranchId] = useState(PHARMACIES[0].id);
  const [focused, setFocused] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onBranch = (e: Event) => {
      const next = (e as CustomEvent<string>).detail;
      if (next && PHARMACIES.some((p) => p.id === next)) setBranchId(next);
    };
    window.addEventListener(BRANCH_CHANGE_EVENT, onBranch);
    return () => window.removeEventListener(BRANCH_CHANGE_EVENT, onBranch);
  }, []);

  useEffect(() => {
    if (!focused) return;
    const onDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setFocused(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFocused(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [focused]);

  const trimmed = query.trim();
  const suggestions = trimmed ? searchMedicines(trimmed, visibleMedicines).slice(0, 5) : [];
  const activeBranch = PHARMACIES.find((p) => p.id === branchId) ?? PHARMACIES[0];

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFocused(false);
    const target = trimmed ? `/medicines?q=${encodeURIComponent(trimmed)}` : "/medicines";
    router.push(target);
  }

  return (
    <div className="mx-auto max-w-3xl">
      {/* Tầng trên: Thanh tìm kiếm nổi */}
      <div ref={boxRef} className="relative z-20 rounded-card border border-pe-border bg-white shadow-elevated">
        <form onSubmit={handleSearchSubmit} className="flex items-center px-4 sm:px-5">
          <Search aria-hidden className="size-5 shrink-0 text-pe-subtle" />
          <label className="min-w-0 flex-1">
            <span className="sr-only">Tìm kiếm thuốc hoặc hoạt chất</span>
            <input
              type="search"
              role="combobox"
              aria-controls="hero-search-suggestions"
              aria-autocomplete="list"
              aria-expanded={focused && trimmed.length > 0}
              className="h-14 w-full bg-transparent pr-2 pl-3 text-base text-pe-ink placeholder:text-pe-subtle focus:outline-none"
              placeholder="Tìm kiếm tên thuốc, hoạt chất hoặc số đăng ký..."
              value={query}
              onFocus={() => setFocused(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setFocused(true);
              }}
            />
          </label>
          {trimmed.length > 0 && (
            <button type="submit" className="btn btn-teal hidden min-h-9 px-4 py-1.5 text-sm sm:inline-flex">
              Tìm kiếm
            </button>
          )}
        </form>

        {/* Đường nhấn đặc trưng màu teal ở nửa trái đáy ô tìm kiếm */}
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-0 left-0 h-[2px] w-1/2 rounded-bl-card bg-pe-teal"
        />

        {focused && trimmed.length > 0 && (
          <div
            id="hero-search-suggestions"
            role="listbox"
            aria-label="Gợi ý thuốc"
            className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-card border border-pe-border bg-white shadow-elevated"
          >
            {suggestions.length > 0 ? (
              <ul className="divide-y divide-pe-border">
                {suggestions.map((med) => {
                  const inStock = activeBranch.stock.includes(med.slug);
                  return (
                    <li key={med.slug}>
                      <Link
                        href={`/medicines/${med.slug}`}
                        onClick={() => setFocused(false)}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-pe-teal-soft"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-pe-ink">{med.name}</span>
                            <RxBadge rx={med.rx} />
                          </div>
                          <p className="mt-0.5 text-sm text-pe-muted">
                            {med.ingredients.join(", ")} · {med.pack}
                            {inStock ? ` · Có sẵn tại ${activeBranch.name}` : " · Xem chi nhánh khác"}
                          </p>
                        </div>
                        <span className="font-bold text-pe-teal tabular-nums">{money(med.price)}</span>
                      </Link>
                    </li>
                  );
                })}
                <li>
                  <Link
                    href={`/medicines?q=${encodeURIComponent(trimmed)}`}
                    onClick={() => setFocused(false)}
                    className="block px-4 py-2.5 text-center text-sm font-semibold text-pe-teal hover:bg-pe-teal-soft"
                  >
                    Xem tất cả kết quả cho &ldquo;{trimmed}&rdquo;
                  </Link>
                </li>
              </ul>
            ) : (
              <div className="px-4 py-4 text-sm text-pe-muted">
                Không thấy thuốc khớp &ldquo;{trimmed}&rdquo;. Bạn có thể{" "}
                <button
                  type="button"
                  onClick={() => {
                    setFocused(false);
                    requestOpenAssistant();
                  }}
                  className="link"
                >
                  mở trợ lý hỏi đáp
                </button>{" "}
                để chuẩn bị câu hỏi cho dược sĩ.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Tầng dưới: Thẻ thao tác nhanh đính dưới thanh tìm kiếm */}
      <div className="relative z-10 -mt-2 rounded-b-card border border-t-0 border-pe-border bg-white px-5 pt-7 pb-6 shadow-card sm:px-8">
        <div className="flex items-center gap-4 text-xs font-medium text-pe-muted">
          <span aria-hidden className="h-px flex-1 bg-pe-border" />
          <span>Hoặc thực hiện nhanh qua</span>
          <span aria-hidden className="h-px flex-1 bg-pe-border" />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 sm:gap-4">
          <button
            type="button"
            onClick={requestOpenAssistant}
            className="flex min-h-12 items-center justify-center gap-2.5 rounded-field border border-pe-border bg-white px-4 py-2.5 text-sm font-semibold text-pe-ink transition-colors hover:border-pe-teal hover:bg-pe-teal-soft hover:text-pe-teal"
          >
            <Bot aria-hidden className="size-5 text-pe-teal" strokeWidth={1.75} />
            Trợ lý hỏi đáp AI
          </button>
          <Link
            href="/submit-prescription"
            className="flex min-h-12 items-center justify-center gap-2.5 rounded-field border border-pe-border bg-white px-4 py-2.5 text-sm font-semibold text-pe-ink transition-colors hover:border-pe-teal hover:bg-pe-teal-soft hover:text-pe-teal"
          >
            <FileUp aria-hidden className="size-5 text-pe-teal" strokeWidth={1.75} />
            Gửi đơn thuốc
          </Link>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs">
          <span className="font-semibold text-pe-muted">Tìm phổ biến:</span>
          {[
            "Paracetamol",
            "Cetirizine",
            "Omeprazole",
            "Amoxicillin",
            "Ibuprofen",
            "Loratadine",
            "Vitamin C",
            "Natri clorid",
          ].map((kw) => (
            <Link
              key={kw}
              href={`/medicines?q=${encodeURIComponent(kw)}`}
              className="rounded-full bg-pe-surface px-2.5 py-1 font-medium text-pe-ink transition-colors hover:bg-pe-teal-soft hover:text-pe-teal"
            >
              {kw}
            </Link>
          ))}
        </div>

        <p className="mt-3.5 text-center text-xs text-pe-muted">
          Dữ liệu minh họa · Thuốc kê đơn cần đơn bác sĩ còn hạn &le; 5 ngày và nhận tại nhà thuốc.
        </p>
      </div>
    </div>
  );
}
