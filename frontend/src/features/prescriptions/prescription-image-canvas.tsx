"use client";

import { useRef, useState } from "react";
import { Eye, Minus, Plus, RotateCcw, Undo2 } from "@/components/ui/icons";
import { cx } from "@/lib/utils";

/**
 * Interactive prescription image viewer with visual-only zoom (50–300%),
 * pointer/keyboard pan, rotate 90°, contrast adjustment, and reset controls.
 * Never mutates the source image file.
 */
export function PrescriptionImageCanvas({
  children,
  caption,
}: {
  children: React.ReactNode;
  caption?: string;
}) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [highContrast, setHighContrast] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef<{ x: number; y: number; originX: number; originY: number } | null>(null);

  const clampZoom = (next: number) => Math.min(3, Math.max(0.5, Number(next.toFixed(2))));

  const zoomIn = () => setZoom((z) => clampZoom(z + 0.25));
  const zoomOut = () => setZoom((z) => clampZoom(z - 0.25));
  const rotate90 = () => setRotation((r) => (((r + 90) % 360) as 0 | 90 | 180 | 270));
  const reset = () => {
    setZoom(1);
    setRotation(0);
    setHighContrast(false);
    setOffset({ x: 0, y: 0 });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaY) < 4) return;
    e.preventDefault();
    setZoom((z) => clampZoom(z + (e.deltaY < 0 ? 0.25 : -0.25)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStart.current = { x: e.clientX, y: e.clientY, originX: offset.x, originY: offset.y };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStart.current) return;
    setOffset({
      x: dragStart.current.originX + (e.clientX - dragStart.current.x),
      y: dragStart.current.originY + (e.clientY - dragStart.current.y),
    });
  };

  const handlePointerUp = () => {
    dragStart.current = null;
    setDragging(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = 28;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setOffset((o) => ({ ...o, x: o.x + step }));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setOffset((o) => ({ ...o, x: o.x - step }));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setOffset((o) => ({ ...o, y: o.y + step }));
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setOffset((o) => ({ ...o, y: o.y - step }));
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      zoomIn();
    } else if (e.key === "-") {
      e.preventDefault();
      zoomOut();
    } else if (e.key === "0") {
      e.preventDefault();
      reset();
    }
  };

  return (
    <div className="relative overflow-hidden rounded-card border border-staff-border bg-staff-surface">
      <div
        tabIndex={0}
        aria-label="Vùng xem ảnh đơn thuốc gốc, cuộn chuột để phóng to thu nhỏ, kéo hoặc dùng phím mũi tên để di chuyển"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className={cx(
          "relative flex min-h-[280px] touch-none items-center justify-center overflow-hidden bg-staff-canvas p-3 pb-16 select-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-pe-teal sm:min-h-[340px]",
          dragging ? "cursor-grabbing" : "cursor-grab",
        )}
      >
        <div
          className={cx("w-full origin-center", !dragging && "transition-transform duration-150")}
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom}) rotate(${rotation}deg)`,
            filter: highContrast ? "contrast(1.28) brightness(1.04)" : undefined,
          }}
        >
          {children}
        </div>
      </div>

      {/* Floating bottom toolbar */}
      <div
        role="toolbar"
        aria-label="Công cụ xem ảnh đơn gốc"
        className="absolute bottom-3 left-1/2 z-10 flex w-max max-w-[calc(100%-24px)] -translate-x-1/2 flex-wrap items-center justify-center gap-1 rounded-field border border-staff-border bg-staff-surface/95 px-2.5 py-1.5 shadow-card backdrop-blur-xs"
      >
        <button
          type="button"
          onClick={zoomOut}
          disabled={zoom <= 0.5}
          aria-label="Thu nhỏ"
          title="Thu nhỏ (-)"
          className="grid size-8 shrink-0 place-items-center rounded-full text-pe-ink transition-colors hover:bg-pe-teal-soft disabled:opacity-40"
        >
          <Minus aria-hidden className="size-4" />
        </button>
        <span className="min-w-11 text-center text-xs font-bold text-pe-ink tabular-nums">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={zoomIn}
          disabled={zoom >= 3}
          aria-label="Phóng to"
          title="Phóng to (+)"
          className="grid size-8 shrink-0 place-items-center rounded-full text-pe-ink transition-colors hover:bg-pe-teal-soft disabled:opacity-40"
        >
          <Plus aria-hidden className="size-4" />
        </button>

        <span aria-hidden className="mx-1 h-4 w-px bg-staff-border" />

        <button
          type="button"
          onClick={rotate90}
          aria-label="Xoay 90 độ"
          title="Xoay 90°"
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap text-pe-ink transition-colors hover:bg-pe-teal-soft"
        >
          <Undo2 aria-hidden className="size-3.5" />
          <span className="hidden sm:inline">Xoay 90°</span>
        </button>
        <button
          type="button"
          onClick={() => setHighContrast((v) => !v)}
          aria-pressed={highContrast}
          aria-label="Tăng tương phản"
          title="Tăng tương phản"
          className={cx(
            "inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap transition-colors",
            highContrast ? "bg-pe-teal text-white" : "text-pe-ink hover:bg-pe-teal-soft",
          )}
        >
          <Eye aria-hidden className="size-3.5" />
          <span className="hidden sm:inline">Tương phản</span>
        </button>
        <button
          type="button"
          onClick={reset}
          aria-label="Đặt lại ảnh"
          title="Đặt lại (0)"
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap text-pe-muted transition-colors hover:bg-pe-surface hover:text-pe-ink"
        >
          <RotateCcw aria-hidden className="size-3.5" />
          <span className="hidden sm:inline">Đặt lại</span>
        </button>
      </div>

      {caption && (
        <p className="border-t border-staff-border bg-staff-surface px-3 py-2 text-xs text-pe-muted">
          {caption}
        </p>
      )}
    </div>
  );
}
