"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, RxBadge } from "@/components/ui";
import {
  ArrowRight,
  FileCheck2,
  LogIn,
  Minus,
  Package,
  Plus,
  ShoppingCart,
  Store,
  Trash2,
  X,
} from "@/components/ui/icons";
import { requestOpenAuth } from "@/features/auth/auth-drawer";
import { packshotForMedicine } from "@/features/medicines/packshot";
import {
  ApiError,
  apiListMyPrescriptions,
  type ApiPrescriptionListEntry,
} from "@/lib/api-client";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { money } from "@/lib/utils";
import { getMedicine } from "@/mocks";
import { useStore } from "@/store";
import { cartProblem, maxQty, packsByPrescription } from "@/store/rules";

export const CART_OPEN_EVENT = "pharmacy:open-cart";

export function requestOpenCart() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(CART_OPEN_EVENT));
  }
}

export function CartDrawer() {
  const {
    account,
    authMode,
    apiToken,
    state,
    cart,
    visibleMedicines,
    setQty,
    addToCart,
  } = useStore();
  const [open, setOpen] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);

  useFocusTrap(drawerRef, open);

  // Live API approved prescriptions fetched only when drawer opens
  const [apiApproved, setApiApproved] = useState<ApiPrescriptionListEntry[]>([]);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadApiPrescriptions = useCallback((token: string) => {
    setApiLoading(true);
    setApiError(null);
    apiListMyPrescriptions(token, 0)
      .then((list) => {
        setApiApproved(list.filter((r) => r.status === "DA_DUYET"));
      })
      .catch((err: unknown) => {
        setApiError(
          err instanceof ApiError ? err.message : "Không tải được danh sách đơn đã duyệt.",
        );
      })
      .finally(() => setApiLoading(false));
  }, []);

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      if (authMode === "api" && apiToken) {
        loadApiPrescriptions(apiToken);
      }
    };
    window.addEventListener(CART_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(CART_OPEN_EVENT, onOpen);
  }, [authMode, apiToken, loadApiPrescriptions]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!open) return null;

  const isStaff = !!account && account.role !== "customer";
  const items = cart.filter((i) => getMedicine(i.slug));
  const rxCount = items
    .filter((i) => getMedicine(i.slug)?.rx)
    .reduce((sum, i) => sum + i.qty, 0);
  const otcCount = items
    .filter((i) => !getMedicine(i.slug)?.rx)
    .reduce((sum, i) => sum + i.qty, 0);
  const totalCount = rxCount + otcCount;
  const subtotal = items.reduce((sum, i) => sum + i.qty * (getMedicine(i.slug)?.price ?? 0), 0);

  const quickApproved =
    authMode === "demo"
      ? visibleMedicines.filter((m) => {
          const max = maxQty(state, m.slug);
          const inCart = cart.find((i) => i.slug === m.slug)?.qty ?? 0;
          return max > inCart;
        })
      : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Giỏ hàng"
      className="no-print fixed inset-0 z-50 flex justify-end"
    >
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className="absolute inset-0 bg-black/45 backdrop-blur-[1px]"
      />

      <aside
        ref={drawerRef}
        tabIndex={-1}
        className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-elevated focus:outline-none"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-pe-border bg-gradient-to-r from-pe-teal-dark to-pe-teal px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-full bg-white/15">
              <ShoppingCart aria-hidden className="size-4.5" />
            </span>
            <div>
              <h2 className="text-base font-bold leading-tight text-white">
                {authMode === "api" ? "Đơn sẵn sàng đặt" : "Giỏ hàng của bạn"}
              </h2>
              <p className="text-xs text-white/85">
                {authMode === "api"
                  ? "Kết nối API máy chủ"
                  : account
                    ? `${totalCount} sản phẩm · dữ liệu minh họa`
                    : "Cần đăng nhập để xem giỏ hàng"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Đóng giỏ hàng"
            className="grid size-9 place-items-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {!account ? (
            <div className="flex h-full flex-col items-center justify-center py-8 text-center">
              <span className="grid size-16 place-items-center rounded-full bg-pe-teal-soft text-pe-teal">
                <ShoppingCart aria-hidden className="size-7" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-pe-ink">Đăng nhập để xem giỏ hàng</h3>
              <p className="mt-2 max-w-xs text-sm leading-6 text-pe-muted">
                Quyền mua thuốc và số lượng được phép đặt phụ thuộc vào đơn bác sĩ hoặc phiếu dược sĩ
                đã duyệt trong tài khoản của bạn.
              </p>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  requestOpenAuth("login");
                }}
                className="btn btn-primary mt-6 h-11 w-full max-w-xs justify-center rounded-full text-sm font-bold"
              >
                <LogIn aria-hidden className="size-4" /> Đăng nhập / Đăng ký
              </button>
              <Link
                href="/medicines"
                onClick={() => setOpen(false)}
                className="mt-3 text-sm font-semibold text-pe-teal hover:underline"
              >
                Tiếp tục xem danh mục thuốc
              </Link>
            </div>
          ) : isStaff ? (
            <div className="flex h-full flex-col items-center justify-center py-8 text-center">
              <p className="text-sm text-pe-muted">
                Tài khoản chuyên môn không sử dụng giỏ hàng mua thuốc.
              </p>
            </div>
          ) : authMode === "api" ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <Badge tone="teal">Kết nối API</Badge>
                <span className="text-xs text-pe-muted">
                  {apiLoading ? "Đang tải..." : `${apiApproved.length} đơn đã duyệt`}
                </span>
              </div>

              {apiError && (
                <div className="rounded-field border border-pe-danger/30 bg-pe-danger-soft p-3 text-xs text-pe-danger">
                  {apiError}
                </div>
              )}

              {apiLoading ? (
                <p className="py-8 text-center text-sm text-pe-muted">
                  Đang kiểm tra đơn đã duyệt từ máy chủ...
                </p>
              ) : apiApproved.length > 0 ? (
                <ul className="space-y-3">
                  {apiApproved.map((rx) => (
                    <li
                      key={rx.id}
                      className="rounded-card border border-pe-border bg-white p-4 shadow-card transition-colors hover:border-pe-teal"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-pe-teal-soft text-pe-teal">
                            <FileCheck2 aria-hidden className="size-4.5" />
                          </span>
                          <div>
                            <p className="text-sm font-bold text-pe-ink">
                              {rx.type === "PHIEU_DUOC_SI" ? "Phiếu dược sĩ" : "Đơn bác sĩ"} ·{" "}
                              {rx.id.slice(0, 8)}
                            </p>
                            <p className="mt-0.5 text-xs text-pe-muted">
                              Phiên bản v{rx.version} ·{" "}
                              {new Date(rx.createdAt).toLocaleDateString("vi-VN")}
                            </p>
                          </div>
                        </div>
                        <Link
                          href={`/cart?prescription=${encodeURIComponent(rx.id)}`}
                          onClick={() => setOpen(false)}
                          className="btn btn-primary min-h-8 shrink-0 rounded-full px-3.5 text-xs font-bold"
                        >
                          Đặt ngay
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="rounded-card border border-dashed border-pe-border bg-pe-surface/70 p-6 text-center">
                  <p className="text-sm font-semibold text-pe-ink">Chưa có đơn nào được duyệt</p>
                  <p className="mt-1 text-xs leading-5 text-pe-muted">
                    Gửi ảnh đơn bác sĩ hoặc trao đổi với dược sĩ để được mở quyền đặt thuốc.
                  </p>
                  <Link
                    href="/submit-prescription"
                    onClick={() => setOpen(false)}
                    className="btn btn-outline mt-4 rounded-full px-5 text-xs font-bold"
                  >
                    Gửi đơn thuốc ngay
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {items.length > 0 ? (
                <>
                  {/* Tóm tắt nhanh Rx vs OTC */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center gap-2 rounded-field border border-pe-border bg-pe-surface/80 px-3 py-2">
                      <Store aria-hidden className="size-4 shrink-0 text-pe-danger" />
                      <span>
                        <strong className="text-pe-ink tabular-nums">{rxCount}</strong>{" "}
                        <span className="text-pe-muted">giữ tại quầy</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 rounded-field border border-pe-border bg-pe-surface/80 px-3 py-2">
                      <Package aria-hidden className="size-4 shrink-0 text-pe-teal" />
                      <span>
                        <strong className="text-pe-ink tabular-nums">{otcCount}</strong>{" "}
                        <span className="text-pe-muted">giao tận nơi</span>
                      </span>
                    </div>
                  </div>

                  <ul className="divide-y divide-pe-border">
                    {items.map((item) => {
                      const med = getMedicine(item.slug)!;
                      const max = maxQty(state, item.slug);
                      const problem = cartProblem(state, item);
                      const rxId = packsByPrescription(state, item.slug)[0]?.prescriptionId;
                      return (
                        <li key={item.slug} className="flex gap-3 py-3.5 first:pt-1">
                          <Link
                            href={`/medicines/${med.slug}`}
                            onClick={() => setOpen(false)}
                            className="size-16 shrink-0 overflow-hidden rounded-xl border border-pe-border/70 bg-pe-surface"
                          >
                            <SafeImage
                              src={packshotForMedicine(med.group, med.rx, med.name)}
                              alt={med.name}
                              bleed
                              className="h-full w-full"
                              imgClassName="object-cover"
                              sizes="64px"
                            />
                          </Link>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <Link
                                href={`/medicines/${med.slug}`}
                                onClick={() => setOpen(false)}
                                className="line-clamp-2 text-sm font-bold leading-snug text-pe-ink hover:text-pe-teal"
                              >
                                {med.name}
                              </Link>
                              <button
                                type="button"
                                onClick={() => setQty(item.slug, 0)}
                                aria-label={`Xóa ${med.name}`}
                                className="shrink-0 rounded-md p-1 text-pe-muted hover:bg-pe-danger-soft hover:text-pe-danger"
                              >
                                <Trash2 aria-hidden className="size-4" />
                              </button>
                            </div>

                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <RxBadge rx={med.rx} />
                              {rxId && (
                                <span className="rounded bg-pe-surface px-1.5 py-0.5 text-xs font-semibold text-pe-muted">
                                  Đơn {rxId}
                                </span>
                              )}
                            </div>

                            {problem && (
                              <p className="mt-1 text-xs font-medium text-pe-danger">{problem}</p>
                            )}

                            <div className="mt-2.5 flex items-center justify-between gap-2">
                              <div className="inline-flex items-center rounded-full border border-pe-border-strong bg-white">
                                <button
                                  type="button"
                                  aria-label={`Bớt ${med.name}`}
                                  onClick={() => setQty(item.slug, item.qty - 1)}
                                  className="grid size-7 place-items-center rounded-l-full text-pe-ink hover:bg-pe-teal-soft"
                                >
                                  <Minus aria-hidden className="size-3" />
                                </button>
                                <span className="w-7 text-center text-xs font-bold tabular-nums">
                                  {item.qty}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Thêm ${med.name}`}
                                  disabled={item.qty >= max}
                                  onClick={() => setQty(item.slug, item.qty + 1)}
                                  className="grid size-7 place-items-center rounded-r-full text-pe-ink hover:bg-pe-teal-soft disabled:opacity-35"
                                >
                                  <Plus aria-hidden className="size-3" />
                                </button>
                              </div>

                              <div className="text-right">
                                <p className="text-sm font-bold text-pe-teal tabular-nums">
                                  {money(item.qty * med.price)}
                                </p>
                                <p className="text-xs text-pe-muted tabular-nums">
                                  {money(med.price)}/hộp · tối đa {max}
                                </p>
                              </div>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </>
              ) : (
                <div className="py-6 text-center">
                  <span className="mx-auto grid size-14 place-items-center rounded-full bg-pe-surface text-pe-muted">
                    <ShoppingCart aria-hidden className="size-6" />
                  </span>
                  <h3 className="mt-3 text-base font-bold text-pe-ink">Giỏ hàng đang trống</h3>
                  <p className="mt-1 text-xs text-pe-muted">
                    Thêm thuốc từ các đơn đã được dược sĩ duyệt bên dưới hoặc tra cứu danh mục.
                  </p>
                </div>
              )}

              {/* Gợi ý nhanh thuốc đã duyệt còn hạn */}
              {quickApproved.length > 0 && (
                <div className="border-t border-pe-border pt-4">
                  <p className="mb-2.5 text-xs font-bold tracking-wider text-pe-muted uppercase">
                    Đã duyệt, sẵn sàng thêm
                  </p>
                  <ul className="space-y-2">
                    {quickApproved.slice(0, 3).map((m) => (
                      <li
                        key={m.slug}
                        className="flex items-center gap-3 rounded-field border border-pe-border bg-pe-surface/50 p-2"
                      >
                        <div className="size-11 shrink-0 overflow-hidden rounded-lg border border-pe-border/70 bg-white">
                          <SafeImage
                            src={packshotForMedicine(m.group, m.rx, m.name)}
                            alt=""
                            bleed
                            className="h-full w-full"
                            imgClassName="object-cover"
                            sizes="44px"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-pe-ink">{m.name}</p>
                          <p className="text-xs font-semibold text-pe-teal tabular-nums">
                            {money(m.price)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => addToCart(m.slug)}
                          className="btn btn-outline min-h-8 shrink-0 rounded-full bg-white px-3 text-xs font-bold text-pe-teal hover:bg-pe-teal hover:text-white"
                        >
                          <Plus aria-hidden className="size-3.5" /> Thêm
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer sticky */}
        {account && !isStaff && (
          <div className="space-y-3 border-t border-pe-border bg-pe-surface/60 px-5 py-4">
            {authMode === "demo" && items.length > 0 && (
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-pe-muted">Tạm tính ({totalCount} món)</span>
                <strong className="text-xl font-bold text-pe-teal tabular-nums">
                  {money(subtotal)}
                </strong>
              </div>
            )}

            <Link
              href="/cart"
              onClick={() => setOpen(false)}
              className="btn btn-primary h-11 w-full justify-center rounded-full text-sm font-bold"
            >
              {authMode === "api" ? "Mở trang đặt thuốc" : "Tiến hành đặt thuốc"}
              <ArrowRight aria-hidden className="size-4" />
            </Link>

            <div className="flex items-center justify-between text-xs font-semibold">
              <Link
                href="/orders"
                onClick={() => setOpen(false)}
                className="text-pe-teal hover:underline"
              >
                Đơn hàng của tôi
              </Link>
              <Link
                href="/medicines"
                onClick={() => setOpen(false)}
                className="text-pe-muted hover:text-pe-teal hover:underline"
              >
                Tiếp tục xem thuốc
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
