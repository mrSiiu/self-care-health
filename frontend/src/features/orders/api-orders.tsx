"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Badge, Card, Empty, Notice, PageHeader } from "@/components/ui";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Package,
  Plus,
  RotateCcw,
  Store,
  X,
} from "@/components/ui/icons";
import {
  ApiError,
  apiCancelMyOrder,
  apiGetMyOrder,
  apiListMyOrders,
  type ApiOrderHeader,
  type ApiOrderView,
} from "@/lib/api-client";
import { statusLabel } from "@/lib/status-labels";
import { cx, money } from "@/lib/utils";

type FilterTab = "all" | "active" | "done" | "cancelled";

const ORDER_STATUS_META: Record<string, { label: string; tone: "teal" | "amber" | "danger" | "gray" }> = {
  MOI: { label: "Mới", tone: "amber" },
  DANG_CHUAN_BI: { label: "Đang chuẩn bị", tone: "teal" },
  SAN_SANG: { label: "Sẵn sàng", tone: "teal" },
  DANG_GIAO: { label: "Đang giao", tone: "teal" },
  HOAN_TAT: { label: "Hoàn tất", tone: "gray" },
  DA_HUY: { label: "Đã hủy", tone: "danger" },
};

function matchApiTab(status: string, tab: FilterTab): boolean {
  if (tab === "all") return true;
  if (tab === "active") {
    return (
      status === "MOI" ||
      status === "DANG_CHUAN_BI" ||
      status === "SAN_SANG" ||
      status === "DANG_GIAO"
    );
  }
  if (tab === "done") return status === "HOAN_TAT";
  return status === "DA_HUY";
}

export function ApiOrders({ token }: { token: string }) {
  const [page, setPage] = useState(0);
  const [tab, setTab] = useState<FilterTab>("all");
  const [orders, setOrders] = useState<ApiOrderHeader[]>([]);
  const [detailMap, setDetailMap] = useState<Record<string, ApiOrderView>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchOrders = useCallback(
    async (targetPage: number) => {
      setLoading(true);
      setError("");
      try {
        setOrders(await apiListMyOrders(token, targetPage));
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Không tải được danh sách đơn đặt.");
      } finally {
        setLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    let active = true;
    apiListMyOrders(token, page)
      .then((items) => {
        if (active) setOrders(items);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof ApiError ? err.message : "Không tải được danh sách đơn đặt.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, page]);

  async function toggleDetail(id: string) {
    if (detailMap[id]) {
      setDetailMap((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      return;
    }
    try {
      const detail = await apiGetMyOrder(token, id);
      setDetailMap((prev) => ({ ...prev, [id]: detail }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không tải được chi tiết đơn.");
    }
  }

  async function cancelOrder(id: string) {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      await apiCancelMyOrder(token, id);
      setNotice(`Đã hủy đơn ${id.slice(0, 8)} và hoàn trả tồn kho theo lô.`);
      await fetchOrders(page);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Chưa hủy được đơn.");
    } finally {
      setBusyId(null);
    }
  }

  const tabs: { id: FilterTab; label: string; count: number }[] = [
    { id: "all", label: "Tất cả", count: orders.length },
    {
      id: "active",
      label: "Đang xử lý",
      count: orders.filter((o) => matchApiTab(o.status, "active")).length,
    },
    {
      id: "done",
      label: "Hoàn tất",
      count: orders.filter((o) => matchApiTab(o.status, "done")).length,
    },
    {
      id: "cancelled",
      label: "Đã hủy",
      count: orders.filter((o) => matchApiTab(o.status, "cancelled")).length,
    },
  ];

  const filtered = orders.filter((o) => matchApiTab(o.status, tab));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Đơn của tôi"
        desc="Theo dõi trạng thái đơn đặt thuốc. Đơn ở trạng thái Mới hoặc Đang chuẩn bị có thể hủy để hoàn lại số lượng đã duyệt."
      >
        <button
          type="button"
          onClick={() => void fetchOrders(page)}
          className="btn btn-outline min-h-10 rounded-full px-4 text-sm"
        >
          <RotateCcw aria-hidden className="size-4" /> Làm mới
        </button>
        <Link href="/cart" className="btn btn-primary min-h-10 rounded-full px-5 text-sm font-bold">
          <Plus aria-hidden className="size-4" /> Đặt thêm đơn mới
        </Link>
      </PageHeader>

      {/* Tab lọc trạng thái */}
      <div
        role="tablist"
        aria-label="Lọc trạng thái đơn hàng"
        className="flex flex-wrap gap-2 rounded-card border border-pe-border bg-white p-2 shadow-card"
      >
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={cx(
                "inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
                active
                  ? "bg-pe-teal text-white"
                  : "text-pe-muted hover:bg-pe-surface hover:text-pe-ink",
              )}
            >
              <span>{t.label}</span>
              <span
                className={cx(
                  "grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-xs font-bold tabular-nums",
                  active ? "bg-white/20 text-white" : "bg-pe-surface text-pe-ink",
                )}
              >
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <Notice tone="danger" title="Không thể thực hiện">
          {error}
        </Notice>
      )}
      {notice && <Notice tone="teal">{notice}</Notice>}

      {loading ? (
        <Card className="py-10 text-center text-pe-muted">Đang tải danh sách đơn...</Card>
      ) : !filtered.length ? (
        <Empty
          title={
            orders.length ? "Không có đơn ở trạng thái này trên trang hiện tại" : "Bạn chưa có đơn đặt thuốc nào"
          }
        >
          <Link href="/cart" className="btn btn-primary mt-4 rounded-full px-6 text-sm font-bold">
            Đặt thuốc từ đơn đã duyệt
          </Link>
        </Empty>
      ) : (
        <div className="space-y-4">
          {filtered.map((o) => {
            const meta = ORDER_STATUS_META[o.status] ?? { label: o.status, tone: "gray" as const };
            const canCancel = o.status === "MOI" || o.status === "DANG_CHUAN_BI";
            const detail = detailMap[o.id];
            const steps =
              o.receipt === "GIAO_HANG"
                ? ["Mới", "Đang chuẩn bị", "Đang giao", "Hoàn tất"]
                : ["Mới", "Đang chuẩn bị", "Sẵn sàng", "Hoàn tất"];
            const stepIdx =
              o.status === "HOAN_TAT"
                ? 3
                : o.status === "SAN_SANG" || o.status === "DANG_GIAO"
                  ? 2
                  : o.status === "DANG_CHUAN_BI"
                    ? 1
                    : 0;

            return (
              <Card key={o.id} className="overflow-hidden p-0">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-pe-border bg-pe-surface/75 px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-2.5 text-sm">
                    <strong className="text-base text-pe-ink">Đơn {o.id.slice(0, 8)}</strong>
                    <span className="inline-flex items-center gap-1 rounded-full border border-pe-border bg-white px-2.5 py-0.5 text-xs font-semibold text-pe-ink">
                      {o.receipt === "TAI_QUAY" ? (
                        <>
                          <Store aria-hidden className="size-3.5 text-pe-danger" /> Nhận tại quầy
                        </>
                      ) : (
                        <>
                          <Package aria-hidden className="size-3.5 text-pe-teal" /> Giao hàng
                        </>
                      )}
                    </span>
                    <span className="rounded-full bg-pe-teal-soft px-2.5 py-0.5 text-xs font-semibold text-pe-teal">
                      Đơn thuốc: {o.prescriptionId.slice(0, 8)}
                    </span>
                    <span className="text-xs text-pe-muted">
                      {new Date(o.createdAt).toLocaleString("vi-VN")}
                    </span>
                  </div>
                  <Badge tone={meta.tone}>{meta.label}</Badge>
                </div>

                <div className="space-y-4 p-5">
                  {o.status === "DA_HUY" ? (
                    <div className="flex items-center gap-2 rounded-field border border-pe-danger/25 bg-pe-danger-soft px-3.5 py-2.5 text-xs font-semibold text-pe-danger">
                      <X aria-hidden className="size-4 shrink-0" />
                      <span>Đơn đã bị hủy và số lượng tồn theo lô đã được hoàn lại.</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-2 rounded-xl border border-pe-border bg-pe-surface/50 px-3 py-3 text-center text-xs sm:text-xs">
                      {steps.map((label, idx) => {
                        const reached = idx <= stepIdx;
                        return (
                          <div key={label} className="flex flex-col items-center gap-1">
                            <span
                              className={cx(
                                "grid size-5 place-items-center rounded-full font-bold sm:size-6",
                                reached
                                  ? "bg-pe-teal text-white"
                                  : "border border-pe-border bg-white text-pe-muted",
                              )}
                            >
                              {reached ? <Check aria-hidden className="size-3" /> : idx + 1}
                            </span>
                            <span
                              className={
                                reached ? "font-semibold text-pe-teal-dark" : "text-pe-muted"
                              }
                            >
                              {label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {detail && (
                    <ul className="divide-y divide-pe-border rounded-xl border border-pe-border bg-pe-surface/70 text-sm">
                      {detail.items.map((line) => (
                        <li key={line.lineId} className="flex items-center justify-between gap-4 px-4 py-2.5">
                          <span>
                            Dòng <code>{line.lineId.slice(0, 8)}</code> × <strong>{line.quantity}</strong>
                          </span>
                          <span className="font-bold text-pe-ink tabular-nums">
                            {money(Number(line.unitPrice))}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-pe-border pt-4">
                    <div className="space-y-1 text-xs text-pe-muted">
                      <p>
                        Thanh toán: <strong className="text-pe-ink">{statusLabel("payment", o.payment)}</strong>
                      </p>
                      {o.address && (
                        <p className="flex items-start gap-1.5">
                          <MapPin aria-hidden className="mt-0.5 size-3.5 shrink-0 text-pe-teal" />
                          <span>{o.address}</span>
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="mr-1 text-right">
                        <p className="text-xs text-pe-muted">Tổng tiền</p>
                        <p className="text-xl font-bold text-pe-teal tabular-nums">
                          {money(Number(o.total))}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void toggleDetail(o.id)}
                        className="btn btn-outline min-h-9 rounded-full px-4 text-xs font-bold"
                      >
                        {detail ? "Ẩn chi tiết dòng" : "Xem chi tiết dòng"}
                      </button>
                      {canCancel && (
                        <button
                          type="button"
                          disabled={busyId === o.id}
                          onClick={() => void cancelOrder(o.id)}
                          className="btn btn-outline min-h-9 rounded-full border-pe-danger/60 px-4 text-xs font-bold text-pe-danger hover:bg-pe-danger-soft"
                        >
                          {busyId === o.id ? "Đang hủy..." : "Hủy đơn"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="btn btn-outline min-h-9 rounded-full px-4 text-sm"
            >
              <ChevronLeft aria-hidden className="size-4" /> Trước
            </button>
            <span className="text-sm text-pe-muted tabular-nums">Trang {page + 1}</span>
            <button
              type="button"
              disabled={orders.length < 24}
              onClick={() => setPage((p) => p + 1)}
              className="btn btn-outline min-h-9 rounded-full px-4 text-sm"
            >
              Sau <ChevronRight aria-hidden className="size-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
