"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { RxBadge } from "@/components/ui";
import { Bot, FileUp, Search } from "@/components/ui/icons";
import { requestOpenAssistant } from "@/features/assistant/assistant-widget";
import { money } from "@/lib/utils";

import { apiListMedicines, type ApiMedicine } from "@/lib/api-client";

export const POPULAR_KEYWORDS = [
  "Paracetamol",
  "Cetirizine",
  "Omeprazole",
  "Amoxicillin",
  "Ibuprofen",
  "Loratadine",
  "Vitamin C",
  "Natri clorid",
];

/**
 * Thanh tìm kiếm toàn cục đặt ngay trên Navbar:
 * - Gợi ý tìm kiếm thuốc tức thì khi gõ
 * - Khi bấm vào ô trống: mở nhanh 2 thao tác (Trợ lý hỏi đáp AI | Gửi đơn thuốc) + 8 từ khóa phổ biến
 * - Dòng từ khóa phổ biến gọn 1 hàng trên màn hình xl+
 */
export function HeaderSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);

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
  const [result, setResult] = useState<{ query: string; items: ApiMedicine[]; failed: boolean } | null>(null);
  const matching = result?.query === trimmed ? result : null;
  const suggestions = matching?.items ?? [];

  useEffect(() => {
    if (!focused || !trimmed) return;
    let active = true;
    const timer = setTimeout(() => {
      void apiListMedicines({ q: trimmed }).then(
        (page) => { if (active) setResult({ query: trimmed, items: page.items.slice(0, 5), failed: false }); },
        () => { if (active) setResult({ query: trimmed, items: [], failed: true }); },
      );
    }, 180);
    return () => { active = false; clearTimeout(timer); };
  }, [focused, trimmed]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (activeIdx >= 0 && suggestions[activeIdx]) {
      setFocused(false);
      setActiveIdx(-1);
      router.push(`/medicines/${suggestions[activeIdx].slug}`);
      return;
    }
    setFocused(false);
    setActiveIdx(-1);
    router.push(trimmed ? `/medicines?q=${encodeURIComponent(trimmed)}` : "/medicines");
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!focused || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === "Escape") {
      setFocused(false);
      setActiveIdx(-1);
    }
  }

  return (
    <div ref={boxRef} className="relative w-full">
      <form
        onSubmit={handleSubmit}
        className="flex h-12 items-center rounded-full border border-pe-border-strong bg-pe-surface pr-1.5 pl-5 transition-colors focus-within:border-pe-teal focus-within:bg-white focus-within:ring-2 focus-within:ring-pe-teal/15"
      >
        <label className="min-w-0 flex-1">
          <span className="sr-only">Tìm kiếm tên thuốc, hoạt chất hoặc số đăng ký</span>
          <input
            type="search"
            role="combobox"
            aria-controls="header-search-popover"
            aria-autocomplete="list"
            aria-expanded={focused}
            aria-activedescendant={
              focused && activeIdx >= 0 && suggestions[activeIdx]
                ? `header-suggestion-${activeIdx}`
                : undefined
            }
            value={query}
            onFocus={() => setFocused(true)}
            onKeyDown={handleKeyDown}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(-1);
              setFocused(true);
            }}
            placeholder="Tìm tên thuốc, hoạt chất, số đăng ký..."
            className="h-full w-full bg-transparent pr-2 text-[15px] text-pe-ink placeholder:text-pe-subtle focus:outline-none"
          />
        </label>

        <Link
          href="/submit-prescription"
          onClick={() => setFocused(false)}
          title="Gửi ảnh đơn thuốc"
          aria-label="Gửi ảnh đơn thuốc"
          className="hidden size-9 shrink-0 place-items-center rounded-full text-pe-teal hover:bg-pe-teal-soft sm:grid"
        >
          <FileUp aria-hidden className="size-4.5" />
        </Link>
        <button
          type="button"
          onClick={() => {
            setFocused(false);
            requestOpenAssistant();
          }}
          title="Trợ lý hỏi đáp AI"
          aria-label="Trợ lý hỏi đáp AI"
          className="hidden size-9 shrink-0 place-items-center rounded-full text-pe-teal hover:bg-pe-teal-soft sm:grid"
        >
          <Bot aria-hidden className="size-4.5" />
        </button>

        <button
          type="submit"
          aria-label="Tìm kiếm"
          title="Tìm kiếm"
          className="ml-1 grid size-10 shrink-0 place-items-center rounded-full bg-pe-teal text-white transition-colors hover:bg-pe-teal-dark"
        >
          <Search aria-hidden className="size-4.5" />
        </button>
      </form>

      {/* Popover khi bấm vào thanh tìm kiếm */}
      {focused && (
        <div
          id="header-search-popover"
          role="listbox"
          aria-label="Tìm kiếm và thao tác nhanh"
          className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-pe-border bg-white shadow-elevated"
        >
          {trimmed.length === 0 ? (
            <div className="p-4">
              <div className="flex items-center gap-3 text-xs font-semibold text-pe-muted">
                <span aria-hidden className="h-px flex-1 bg-pe-border" />
                <span>Hoặc thực hiện nhanh qua</span>
                <span aria-hidden className="h-px flex-1 bg-pe-border" />
              </div>

              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setFocused(false);
                    requestOpenAssistant();
                  }}
                  className="flex min-h-11 items-center justify-center gap-2 rounded-field border border-pe-border bg-white px-3 text-sm font-semibold text-pe-ink transition-colors hover:border-pe-teal hover:bg-pe-teal-soft hover:text-pe-teal"
                >
                  <Bot aria-hidden className="size-4.5 text-pe-teal" />
                  Trợ lý hỏi đáp AI
                </button>
                <Link
                  href="/submit-prescription"
                  onClick={() => setFocused(false)}
                  className="flex min-h-11 items-center justify-center gap-2 rounded-field border border-pe-border bg-white px-3 text-sm font-semibold text-pe-ink transition-colors hover:border-pe-teal hover:bg-pe-teal-soft hover:text-pe-teal"
                >
                  <FileUp aria-hidden className="size-4.5 text-pe-teal" />
                  Gửi đơn thuốc
                </Link>
              </div>

              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold text-pe-muted">Tìm phổ biến:</p>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_KEYWORDS.map((kw) => (
                    <Link
                      key={kw}
                      href={`/medicines?q=${encodeURIComponent(kw)}`}
                      onClick={() => setFocused(false)}
                      className="rounded-full bg-pe-surface px-3 py-1 text-xs font-medium text-pe-ink transition-colors hover:bg-pe-teal-soft hover:text-pe-teal"
                    >
                      {kw}
                    </Link>
                  ))}
                </div>
              </div>

              <p className="mt-3 border-t border-pe-border pt-2.5 text-center text-xs text-pe-muted">
                Thuốc kê đơn cần đơn bác sĩ còn hạn &le; 5 ngày và nhận tại nhà thuốc.
              </p>
            </div>
          ) : suggestions.length > 0 ? (
            <ul className="divide-y divide-pe-border">
              {suggestions.map((med, idx) => {
                const highlighted = idx === activeIdx;
                return (
                  <li
                    key={med.slug}
                    id={`header-suggestion-${idx}`}
                    role="option"
                    aria-selected={highlighted}
                  >
                    <Link
                      href={`/medicines/${med.slug}`}
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => {
                        setFocused(false);
                        setActiveIdx(-1);
                      }}
                      className={
                        highlighted
                          ? "flex flex-wrap items-center justify-between gap-3 bg-pe-teal-soft px-4 py-2.5"
                          : "flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 hover:bg-pe-teal-soft"
                      }
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-pe-ink">{med.name}</span>
                          <RxBadge rx={med.prescription} />
                        </div>
                        <p className="mt-0.5 truncate text-xs text-pe-muted">
                          {[med.registrationNumber, med.packageSize].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-pe-teal tabular-nums">{money(med.price)}</span>
                    </Link>
                  </li>
                );
              })}
              <li>
                <Link
                  href={`/medicines?q=${encodeURIComponent(trimmed)}`}
                  onClick={() => setFocused(false)}
                  className="block px-4 py-2.5 text-center text-xs font-bold text-pe-teal hover:bg-pe-teal-soft"
                >
                  Xem tất cả kết quả cho &ldquo;{trimmed}&rdquo;
                </Link>
              </li>
            </ul>
          ) : (
            <div className="px-4 py-4 text-xs text-pe-muted">
              Không thấy thuốc khớp &ldquo;{trimmed}&rdquo;.{" "}
              <button
                type="button"
                onClick={() => {
                  setFocused(false);
                  requestOpenAssistant();
                }}
                className="font-semibold text-pe-teal hover:underline"
              >
                Mở trợ lý hỏi đáp AI
              </button>{" "}
              để chuẩn bị câu hỏi cho dược sĩ.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
