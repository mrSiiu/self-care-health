"use client";

import Link from "next/link";
import { useState } from "react";
import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, Card, Empty, Notice, OrderStatusBadge, PageHeader } from "@/components/ui";
import {
  Check,
  MapPin,
  MessageCircle,
  Package,
  ShoppingCart,
  Store,
  X,
} from "@/components/ui/icons";
import { requestOpenConsultation } from "@/features/consultation/consultation-widget";
import { packshotForMedicine } from "@/features/medicines/packshot";
import { ApiOrders } from "@/features/orders/api-orders";
import { getMedicine } from "@/mocks";
import { useStore } from "@/store";
import type { OrderStatus } from "@/types";
import { cx, dmy, money } from "@/lib/utils";

type FilterTab = "all" | "active" | "done" | "cancelled";

export function Orders() {
  const { authMode, apiToken } = useStore();
  if (authMode === "api" && apiToken) {
    return <ApiOrders token={apiToken} />;
  }
  return <DemoOrders />;
}

function matchTab(status: OrderStatus, tab: FilterTab): boolean {
  if (tab === "all") return true;
  if (tab === "active") return status === "preparing" || status === "ready";
  if (tab === "done") return status === "completed";
  return status === "cancelled";
}

function DemoOrders() {
  const { orders, cancelDemoOrder } = useStore();
  const [tab, setTab] = useState<FilterTab>("all");

  const tabs: { id: FilterTab; label: string; count: number }[] = [
    { id: "all", label: "Tất cả", count: orders.length },
    {
      id: "active",
      label: "Đang xử lý",
      count: orders.filter((o) => matchTab(o.status, "active")).length,
    },
    {
      id: "done",
      label: "Hoàn tất",
      count: orders.filter((o) => matchTab(o.status, "done")).length,
    },
    {
      id: "cancelled",
      label: "Đã hủy",
      count: orders.filter((o) => matchTab(o.status, "cancelled")).length,
    },
  ];

  const filtered = orders.filter((o) => matchTab(o.status, tab));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Đơn của tôi"
        desc="Theo dõi trạng thái đơn giao tận nơi và thuốc đang giữ tại nhà thuốc."
      >
        <Badge tone="amber">Dữ liệu minh họa</Badge>
        <Link href="/medicines" className="btn btn-primary min-h-10 rounded-full px-5 text-sm font-bold">
          <ShoppingCart aria-hidden className="size-4" /> Mua thêm thuốc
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

      {!filtered.length ? (
        <Empty title={orders.length ? "Không có đơn ở trạng thái này" : "Bạn chưa đặt đơn nào"}>
          <Link href="/medicines" className="btn btn-primary mt-4 rounded-full px-6 text-sm font-bold">
            Khám phá danh mục thuốc
          </Link>
        </Empty>
      ) : (
        <div className="space-y-5">
          {filtered.map((o) => {
            const total = o.items.reduce(
              (n, i) => n + i.qty * (getMedicine(i.slug)?.price ?? 0),
              0,
            );
            const firstSlug = o.items[0]?.slug;
            const steps =
              o.method === "delivery"
                ? ["Đã tiếp nhận", "Đang chuẩn bị", "Đang giao", "Hoàn tất"]
                : ["Đã tiếp nhận", "Đang chuẩn bị", "Sẵn sàng nhận", "Hoàn tất"];
            const stepIdx =
              o.status === "completed" ? 3 : o.status === "ready" ? 2 : 1;

            return (
              <Card key={o.id} className="overflow-hidden p-0">
                {/* Thanh tiêu đề đơn */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-pe-border bg-pe-surface/75 px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-2.5 text-sm">
                    <strong className="text-base text-pe-ink">Đơn {o.id}</strong>
                    <span className="inline-flex items-center gap-1 rounded-full border border-pe-border bg-white px-2.5 py-0.5 text-xs font-semibold text-pe-ink">
                      {o.method === "delivery" ? (
                        <>
                          <Package aria-hidden className="size-3.5 text-pe-teal" /> Giao tận nơi
                        </>
                      ) : (
                        <>
                          <Store aria-hidden className="size-3.5 text-pe-danger" /> Giữ tại nhà thuốc
                        </>
                      )}
                    </span>
                    <span className="rounded-full bg-pe-teal-soft px-2.5 py-0.5 text-xs font-semibold text-pe-teal">
                      Theo {o.prescriptionId}
                    </span>
                    <span className="text-xs text-pe-muted">Đặt ngày {dmy(o.createdAt)}</span>
                  </div>
                  <OrderStatusBadge status={o.status} />
                </div>

                <div className="space-y-4 p-5">
                  {/* Thanh tiến trình đơn hàng */}
                  {o.status === "cancelled" ? (
                    <div className="flex items-center gap-2 rounded-field border border-pe-danger/25 bg-pe-danger-soft px-3.5 py-2.5 text-xs font-semibold text-pe-danger">
                      <X aria-hidden className="size-4 shrink-0" />
                      <span>Đơn đã hủy. Số lượng thuốc đã duyệt được hoàn lại để đặt lần khác.</span>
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

                  {/* Danh sách sản phẩm kèm ảnh thật */}
                  <ul className="divide-y divide-pe-border">
                    {o.items.map((i) => {
                      const med = getMedicine(i.slug);
                      if (!med) return null;
                      return (
                        <li key={i.slug} className="flex items-center gap-3.5 py-3 first:pt-1 last:pb-1">
                          <Link
                            href={`/medicines/${med.slug}`}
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
                            <Link
                              href={`/medicines/${med.slug}`}
                              className="font-bold text-pe-ink hover:text-pe-teal hover:underline"
                            >
                              {med.name}
                            </Link>
                            <p className="mt-0.5 text-xs text-pe-muted">
                              {med.pack} · {i.qty} × {money(med.price)}
                            </p>
                          </div>
                          <p className="text-sm font-bold text-pe-ink tabular-nums">
                            {money(i.qty * med.price)}
                          </p>
                        </li>
                      );
                    })}
                  </ul>

                  {o.note && (
                    <Notice tone={o.status === "cancelled" ? "danger" : "teal"} title="Dược sĩ ghi chú">
                      {o.note}
                    </Notice>
                  )}

                  {/* Footer thông tin nhận & hành động */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-pe-border pt-4">
                    <div className="space-y-2 text-xs text-pe-muted">
                      <p className="flex items-start gap-1.5">
                        <MapPin aria-hidden className="mt-0.5 size-3.5 shrink-0 text-pe-teal" />
                        <span>
                          {o.method === "delivery" ? "Giao đến" : "Nhận tại"}:{" "}
                          <strong className="text-pe-ink">{o.place}</strong>
                        </span>
                      </p>
                      {o.status !== "completed" && o.status !== "cancelled" && (
                        <div className="flex items-center gap-2">
                          <SafeImage
                            src={images.pharmacist_avatar}
                            alt=""
                            round
                            className="size-7 shrink-0"
                            sizes="28px"
                          />
                          <span>DS. Hoàng Mai Chi phụ trách đơn này</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="mr-1 text-right">
                        <p className="text-xs text-pe-muted">Tổng tiền</p>
                        <p className="text-xl font-bold text-pe-teal tabular-nums">
                          {money(total)}
                        </p>
                      </div>

                      {o.status === "preparing" && (
                        <button
                          type="button"
                          onClick={() => cancelDemoOrder(o.id)}
                          className="btn btn-outline min-h-9 rounded-full border-pe-danger/60 px-4 text-xs font-bold text-pe-danger hover:bg-pe-danger-soft"
                        >
                          Hủy đơn
                        </button>
                      )}
                      {o.status !== "completed" && o.status !== "cancelled" && (
                        <button
                          type="button"
                          onClick={requestOpenConsultation}
                          className="btn btn-outline min-h-9 rounded-full px-4 text-xs font-bold"
                        >
                          <MessageCircle aria-hidden className="size-3.5" /> Nhắn dược sĩ
                        </button>
                      )}
                      {firstSlug && (
                        <Link
                          href={`/medicines/${firstSlug}`}
                          className="btn btn-outline min-h-9 rounded-full border-pe-teal/40 px-4 text-xs font-bold text-pe-teal hover:bg-pe-teal-soft"
                        >
                          Xem thuốc
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
