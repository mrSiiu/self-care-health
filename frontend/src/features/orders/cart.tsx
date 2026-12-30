"use client";

import Link from "next/link";
import { useState } from "react";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, Card, Empty, Field, Notice, RxBadge } from "@/components/ui";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  MapPin,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Store,
  Trash2,
} from "@/components/ui/icons";
import { packshotForMedicine } from "@/features/medicines/packshot";
import { ApiCheckout } from "@/features/orders/api-checkout";
import { PHARMACIES, PROFILE, getMedicine } from "@/mocks";
import { useStore } from "@/store";
import { cartProblem, maxQty, packsByPrescription } from "@/store/rules";
import type { CartItem, Order } from "@/types";
import { cx, dmy, money } from "@/lib/utils";

export function Cart({ initialPrescriptionId = "" }: { initialPrescriptionId?: string } = {}) {
  const { authMode, apiToken } = useStore();
  if (authMode === "api" && apiToken) {
    return <ApiCheckout token={apiToken} initialPrescriptionId={initialPrescriptionId} />;
  }
  return <DemoCart />;
}

function CheckoutSteps({ stage }: { stage: 1 | 2 | 3 }) {
  const steps: { id: 1 | 2 | 3; label: string }[] = [
    { id: 1, label: "Giỏ hàng" },
    { id: 2, label: "Giao nhận & Thanh toán" },
    { id: 3, label: "Hoàn tất" },
  ];
  return (
    <ol className="grid gap-2 rounded-card border border-pe-border bg-white p-3 shadow-card sm:grid-cols-3">
      {steps.map((s) => {
        const done = stage > s.id;
        const active = stage === s.id;
        return (
          <li
            key={s.id}
            className={cx(
              "flex items-center gap-2.5 rounded-field px-3 py-2 text-xs font-semibold transition-colors sm:text-sm",
              active
                ? "bg-pe-teal-soft text-pe-teal"
                : done
                  ? "bg-pe-surface text-pe-teal-dark"
                  : "text-pe-muted",
            )}
          >
            <span
              className={cx(
                "grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold",
                active || done
                  ? "bg-pe-teal text-white"
                  : "bg-pe-surface text-pe-muted border border-pe-border",
              )}
            >
              {done ? <Check aria-hidden className="size-3.5" /> : s.id}
            </span>
            <span>{s.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function DemoCart() {
  const {
    state,
    cart,
    visibleMedicines,
    setQty,
    addToCart,
    placeOrderWithReceipt,
  } = useStore();
  const [shopId, setShopId] = useState("");
  const [recipientName, setRecipientName] = useState(PROFILE.name);
  const [recipientPhone, setRecipientPhone] = useState(PROFILE.contacts[0]?.phone ?? "0900 000 000");
  const [address, setAddress] = useState(PROFILE.address);
  const [deliveryNote, setDeliveryNote] = useState("");
  const [placedOrders, setPlacedOrders] = useState<Order[]>([]);

  const items = cart.filter((i) => getMedicine(i.slug));
  const problems = items.flatMap((i) => {
    const reason = cartProblem(state, i);
    return reason ? [{ ...i, reason }] : [];
  });
  const valid = items.filter((i) => cartProblem(state, i) === null);
  const rx = valid.filter((i) => getMedicine(i.slug)!.rx);
  const otc = valid.filter((i) => !getMedicine(i.slug)!.rx);
  const sum = (l: CartItem[]) => l.reduce((n, i) => n + i.qty * getMedicine(i.slug)!.price, 0);
  const qtySum = (l: CartItem[]) => l.reduce((n, i) => n + i.qty, 0);
  const shops = PHARMACIES.filter((p) => rx.every((i) => p.stock.includes(i.slug)));
  const shop = shops.find((p) => p.id === shopId) ?? shops[0];
  const rxTotal = sum(rx);
  const otcTotal = sum(otc);
  const totalCount = qtySum(rx) + qtySum(otc);

  const quickApproved = visibleMedicines.filter((m) => {
    const max = maxQty(state, m.slug);
    const inCart = cart.find((i) => i.slug === m.slug)?.qty ?? 0;
    return max > inCart;
  });

  const handlePlace = (method: Order["method"]) => {
    const place =
      method === "pickup"
        ? shop!.name
        : [address.trim(), recipientName.trim() ? `Người nhận: ${recipientName.trim()}` : ""]
            .filter(Boolean)
            .join(" · ");
    const created = placeOrderWithReceipt(method, place);
    if (created.length > 0) {
      setPlacedOrders(created);
    }
  };

  const renderLines = (list: CartItem[]) => (
    <div>
      <div className="hidden grid-cols-[minmax(0,1fr)_105px_124px_110px_40px] items-center gap-3 border-b border-pe-border pb-2.5 text-xs font-bold tracking-wider text-pe-muted uppercase md:grid">
        <span>Sản phẩm</span>
        <span className="text-right">Đơn giá</span>
        <span className="text-center">Số lượng</span>
        <span className="text-right">Thành tiền</span>
        <span className="sr-only">Xóa</span>
      </div>
      <ul className="divide-y divide-pe-border">
        {list.map((i) => {
          const med = getMedicine(i.slug)!;
          const max = maxQty(state, i.slug);
          const rxId = packsByPrescription(state, i.slug)[0]?.prescriptionId;
          return (
            <li
              key={i.slug}
              className="grid items-center gap-3 py-4 md:grid-cols-[minmax(0,1fr)_105px_124px_110px_40px]"
            >
              <div className="flex items-center gap-3.5 min-w-0">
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
                    className="line-clamp-2 text-sm font-bold leading-snug text-pe-ink hover:text-pe-teal hover:underline"
                  >
                    {med.name}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <RxBadge rx={med.rx} />
                    {rxId && (
                      <span className="rounded bg-pe-surface px-1.5 py-0.5 text-xs font-semibold text-pe-muted">
                        Theo đơn {rxId}
                      </span>
                    )}
                    <span className="text-xs text-pe-muted">{med.pack}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm md:block md:text-right">
                <span className="text-xs text-pe-muted md:hidden">Đơn giá</span>
                <span className="font-semibold text-pe-ink tabular-nums">{money(med.price)}</span>
              </div>

              <div className="flex items-center justify-between gap-2 md:flex-col md:items-center md:gap-1">
                <span className="text-xs text-pe-muted md:hidden">Số lượng</span>
                <div className="inline-flex items-center rounded-full border border-pe-border-strong bg-white">
                  <button
                    type="button"
                    aria-label={`Bớt ${med.name}`}
                    className="grid size-8 place-items-center rounded-l-full hover:bg-pe-teal-soft"
                    onClick={() => setQty(i.slug, i.qty - 1)}
                  >
                    <Minus aria-hidden className="size-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm font-bold tabular-nums">{i.qty}</span>
                  <button
                    type="button"
                    aria-label={`Thêm ${med.name}`}
                    disabled={i.qty >= max}
                    className="grid size-8 place-items-center rounded-r-full hover:bg-pe-teal-soft disabled:opacity-35"
                    onClick={() => setQty(i.slug, i.qty + 1)}
                  >
                    <Plus aria-hidden className="size-3.5" />
                  </button>
                </div>
                <span className="hidden text-xs text-pe-muted md:block">Tối đa {max}</span>
              </div>

              <div className="flex items-center justify-between md:block md:text-right">
                <span className="text-xs text-pe-muted md:hidden">Thành tiền</span>
                <span className="text-sm font-bold text-pe-teal tabular-nums">
                  {money(i.qty * med.price)}
                </span>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  aria-label={`Xóa ${med.name}`}
                  onClick={() => setQty(i.slug, 0)}
                  className="grid size-9 place-items-center rounded-full text-pe-muted transition-colors hover:bg-pe-danger-soft hover:text-pe-danger"
                >
                  <Trash2 aria-hidden className="size-4" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );

  const quickAddShelf = quickApproved.length > 0 && (
    <section className="rounded-card border border-pe-border bg-white p-5 shadow-card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-pe-ink">Thuốc đã duyệt có thể thêm nhanh</h2>
          <p className="text-xs text-pe-muted">
            Các sản phẩm thuộc đơn bác sĩ / phiếu dược sĩ còn hạn trong tài khoản mẫu của bạn.
          </p>
        </div>
        <Link href="/medicines" className="text-xs font-semibold text-pe-teal hover:underline">
          Xem toàn bộ danh mục &rarr;
        </Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {quickApproved.map((med) => (
          <div
            key={med.slug}
            className="flex items-center gap-3 rounded-xl border border-pe-border bg-pe-surface/50 p-3 transition-colors hover:border-pe-teal"
          >
            <div className="size-14 shrink-0 overflow-hidden rounded-lg border border-pe-border/70 bg-white">
              <SafeImage
                src={packshotForMedicine(med.group, med.rx, med.name)}
                alt={med.name}
                bleed
                className="h-full w-full"
                imgClassName="object-cover"
                sizes="56px"
              />
            </div>
            <div className="min-w-0 flex-1">
              <Link
                href={`/medicines/${med.slug}`}
                className="line-clamp-1 text-sm font-bold text-pe-ink hover:text-pe-teal"
              >
                {med.name}
              </Link>
              <p className="text-xs font-bold text-pe-teal tabular-nums">{money(med.price)}</p>
              <button
                type="button"
                onClick={() => addToCart(med.slug)}
                className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-pe-teal/40 bg-white px-2.5 py-0.5 text-xs font-bold text-pe-teal transition-colors hover:bg-pe-teal hover:text-white"
              >
                <Plus aria-hidden className="size-3" /> Thêm vào giỏ
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );

  // Biên nhận xác nhận sau khi đặt hàng thành công
  if (placedOrders.length > 0 && items.length === 0) {
    const grandTotal = placedOrders.reduce(
      (acc, o) => acc + o.items.reduce((s, i) => s + i.qty * (getMedicine(i.slug)?.price ?? 0), 0),
      0,
    );
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[28px] leading-[1.25] font-bold tracking-[-0.25px] text-pe-ink sm:text-[32px] sm:leading-[1.22] lg:text-[36px]">Xác nhận đặt thuốc</h1>
          <Badge tone="amber">Dữ liệu minh họa</Badge>
        </div>

        <CheckoutSteps stage={3} />

        <Card className="mx-auto max-w-3xl space-y-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-pe-teal-soft text-pe-teal">
              <CheckCircle2 aria-hidden className="size-8" />
            </span>
            <div>
              <h2 className="text-2xl font-bold text-pe-ink">Đặt thuốc thành công!</h2>
              <p className="text-sm text-pe-muted">
                Hệ thống đã ghi nhận {placedOrders.length} đơn đặt hàng. Dược sĩ sẽ kiểm tra và chuẩn bị
                thuốc cho bạn.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {placedOrders.map((o) => {
              const oTotal = o.items.reduce(
                (s, i) => s + i.qty * (getMedicine(i.slug)?.price ?? 0),
                0,
              );
              const steps =
                o.method === "delivery"
                  ? ["Đã tiếp nhận", "Đang chuẩn bị", "Đang giao", "Hoàn tất"]
                  : ["Đã tiếp nhận", "Đang chuẩn bị", "Sẵn sàng nhận", "Hoàn tất"];
              return (
                <div
                  key={o.id}
                  className="overflow-hidden rounded-xl border border-pe-border bg-white"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-pe-border bg-pe-surface px-4 py-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-pe-ink">Mã đơn: {o.id}</strong>
                      <Badge tone="teal">
                        {o.method === "delivery" ? "Giao tận nơi" : "Giữ tại quầy"}
                      </Badge>
                      <span className="text-xs text-pe-muted">
                        Đơn thuốc: {o.prescriptionId} · {dmy(o.createdAt)}
                      </span>
                    </div>
                    <strong className="text-pe-teal tabular-nums">{money(oTotal)}</strong>
                  </div>

                  {/* Thanh tiến trình trạng thái */}
                  <div className="grid grid-cols-4 gap-2 border-b border-pe-border px-4 py-3 text-center text-xs">
                    {steps.map((label, idx) => (
                      <div key={label} className="flex flex-col items-center gap-1">
                        <span
                          className={cx(
                            "grid size-5 place-items-center rounded-full font-bold",
                            idx <= 1
                              ? "bg-pe-teal text-white"
                              : "bg-pe-surface text-pe-muted border border-pe-border",
                          )}
                        >
                          {idx <= 1 ? <Check aria-hidden className="size-3" /> : idx + 1}
                        </span>
                        <span className={idx <= 1 ? "font-semibold text-pe-teal-dark" : "text-pe-muted"}>
                          {label}
                        </span>
                      </div>
                    ))}
                  </div>

                  <ul className="divide-y divide-pe-border px-4">
                    {o.items.map((line) => {
                      const med = getMedicine(line.slug);
                      if (!med) return null;
                      return (
                        <li key={line.slug} className="flex items-center gap-3 py-3 text-sm">
                          <div className="size-12 shrink-0 overflow-hidden rounded-lg border border-pe-border/70 bg-pe-surface">
                            <SafeImage
                              src={packshotForMedicine(med.group, med.rx, med.name)}
                              alt={med.name}
                              bleed
                              className="h-full w-full"
                              imgClassName="object-cover"
                              sizes="48px"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-pe-ink">{med.name}</p>
                            <p className="text-xs text-pe-muted">
                              {line.qty} × {money(med.price)} ({med.pack})
                            </p>
                          </div>
                          <span className="font-bold text-pe-ink tabular-nums">
                            {money(line.qty * med.price)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="border-t border-pe-border bg-pe-surface/50 px-4 py-2.5 text-xs text-pe-muted">
                    {o.method === "delivery" ? "Giao đến" : "Nhận & thanh toán tại quầy"}:{" "}
                    <strong className="text-pe-ink">{o.place}</strong>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between rounded-xl bg-pe-teal-soft/70 px-5 py-3.5">
            <span className="text-sm font-semibold text-pe-teal-dark">Tổng giá trị đơn hàng</span>
            <strong className="text-2xl font-bold text-pe-teal tabular-nums">
              {money(grandTotal)}
            </strong>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/orders"
              className="btn btn-primary h-11 rounded-full px-6 text-sm font-bold"
            >
              Theo dõi đơn hàng <ArrowRight aria-hidden className="size-4" />
            </Link>
            <Link
              href="/medicines"
              className="btn btn-outline h-11 rounded-full px-6 text-sm font-bold"
            >
              Tiếp tục mua thuốc
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <nav aria-label="Đường dẫn trang" className="mb-1.5 flex items-center gap-1.5 text-sm text-pe-muted">
            <Link href="/" className="hover:text-pe-teal">
              Trang chủ
            </Link>
            <ChevronRight aria-hidden className="size-3.5 text-pe-subtle" />
            <span className="font-semibold text-pe-teal">Giỏ hàng &amp; Đặt thuốc</span>
          </nav>
          <h1 className="text-[28px] leading-[1.25] font-bold tracking-[-0.25px] text-pe-ink sm:text-[32px] sm:leading-[1.22] lg:text-[36px]">Giỏ hàng của bạn</h1>
        </div>
        <Badge tone="amber">Dữ liệu minh họa</Badge>
      </div>

      <CheckoutSteps stage={items.length > 0 ? 2 : 1} />

      {placedOrders.length > 0 && (
        <Notice tone="teal" title="Đã ghi nhận đơn vừa đặt">
          Bạn vẫn còn món khác trong giỏ hàng bên dưới. Xem đơn đã tạo tại{" "}
          <Link href="/orders" className="link">
            Đơn của tôi
          </Link>
          .
        </Notice>
      )}

      {!items.length ? (
        <div className="space-y-6">
          <Empty title="Giỏ hàng đang trống">
            <p>Hãy thêm thuốc đã được duyệt hoặc gửi đơn bác sĩ để bắt đầu đặt thuốc.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <Link href="/medicines" className="btn btn-primary rounded-full px-6">
                <ShoppingCart aria-hidden className="size-4" /> Tra cứu thuốc
              </Link>
              <Link href="/submit-prescription" className="btn btn-outline rounded-full px-5">
                Gửi đơn thuốc
              </Link>
            </div>
          </Empty>
          {quickAddShelf}
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-5 min-w-0">
            {problems.length > 0 && (
              <Card>
                <h2 className="text-lg font-bold text-pe-danger">Chưa đặt được</h2>
                <ul className="divide-y divide-pe-border">
                  {problems.map((i) => {
                    const med = getMedicine(i.slug)!;
                    const max = maxQty(state, i.slug);
                    return (
                      <li key={i.slug} className="flex flex-wrap items-center gap-4 py-4">
                        <div className="min-w-0 flex-1 basis-56">
                          <p className="font-semibold">
                            {i.qty} × {med.name}
                          </p>
                          <p className="text-sm text-pe-danger">{i.reason}</p>
                        </div>
                        {max > 0 && (
                          <button
                            type="button"
                            className="btn btn-outline rounded-full text-sm"
                            onClick={() => setQty(i.slug, max)}
                          >
                            Giảm còn {max}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-outline rounded-full text-sm"
                          onClick={() => setQty(i.slug, 0)}
                        >
                          <Trash2 aria-hidden className="size-4" /> Bỏ khỏi giỏ
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            )}

            {rx.length > 0 && (
              <Card className="space-y-5">
                <div className="flex items-center gap-3 border-b border-pe-border pb-3.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-pe-danger-soft text-pe-danger">
                    <Store aria-hidden className="size-5" />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-pe-ink">
                      Giữ tại nhà thuốc (Thuốc kê đơn)
                    </h2>
                    <p className="text-xs text-pe-muted">
                      Mang đơn bác sĩ gốc khi đến nhận và thanh toán trực tiếp tại quầy (luật L2).
                    </p>
                  </div>
                </div>

                {renderLines(rx)}

                <div className="space-y-3 border-t border-pe-border pt-4">
                  <p className="text-sm font-bold text-pe-ink">Chọn chi nhánh nhận thuốc</p>
                  {shops.length > 0 ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {shops.map((p) => {
                        const active = shop?.id === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setShopId(p.id)}
                            className={cx(
                              "relative flex flex-col gap-1 rounded-xl border p-3.5 text-left transition-all",
                              active
                                ? "border-2 border-pe-teal bg-pe-teal-soft/50"
                                : "border-pe-border bg-white hover:border-pe-teal/50",
                            )}
                          >
                            {active && (
                              <span
                                aria-hidden
                                className="absolute top-0 right-0 grid size-5 place-items-center rounded-tr-[10px] rounded-bl-lg bg-pe-teal text-white"
                              >
                                <Check className="size-3" />
                              </span>
                            )}
                            <span className="pr-6 text-sm font-bold text-pe-ink">{p.name}</span>
                            <span className="flex items-start gap-1.5 text-xs text-pe-muted">
                              <MapPin aria-hidden className="mt-0.5 size-3.5 shrink-0 text-pe-teal" />
                              <span>
                                {p.address} ({p.distanceKm.toLocaleString("vi-VN")} km)
                              </span>
                            </span>
                            <span className="flex items-center gap-1.5 text-xs text-pe-muted">
                              <Clock aria-hidden className="size-3.5 shrink-0 text-pe-teal" />
                              <span>{p.hours}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <Notice tone="amber" title="Không nhà thuốc nào có đủ các thuốc này">
                      Bớt một thuốc để đặt giữ ở từng nhà thuốc.
                    </Notice>
                  )}
                </div>
              </Card>
            )}

            {otc.length > 0 && (
              <Card className="space-y-5">
                <div className="flex items-center gap-3 border-b border-pe-border pb-3.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-pe-teal-soft text-pe-teal">
                    <Package aria-hidden className="size-5" />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-pe-ink">
                      Giao tận nơi (Thuốc không kê đơn đã duyệt)
                    </h2>
                    <p className="text-xs text-pe-muted">
                      Đã được dược sĩ duyệt phiếu. Kiểm tra hàng và thanh toán khi nhận (COD).
                    </p>
                  </div>
                </div>

                {renderLines(otc)}

                <div className="space-y-4 border-t border-pe-border pt-4">
                  <p className="text-sm font-bold text-pe-ink">Thông tin người nhận &amp; thanh toán</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Tên người nhận">
                      <input
                        className="field"
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                      />
                    </Field>
                    <Field label="Số điện thoại (minh họa)">
                      <input
                        className="field"
                        value={recipientPhone}
                        onChange={(e) => setRecipientPhone(e.target.value)}
                      />
                    </Field>
                  </div>
                  <Field label="Địa chỉ giao hàng">
                    <input
                      className="field"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                    />
                  </Field>
                  <Field label="Ghi chú giao hàng (không bắt buộc)">
                    <input
                      className="field"
                      placeholder="Ví dụ: Gọi trước khi giao, gửi ở sảnh..."
                      value={deliveryNote}
                      onChange={(e) => setDeliveryNote(e.target.value)}
                    />
                  </Field>

                  <div className="relative flex items-center gap-3 rounded-xl border-2 border-pe-teal bg-pe-teal-soft/45 p-3.5">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-pe-teal">
                      <Package aria-hidden className="size-4.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-pe-ink">
                        Thanh toán tiền mặt khi nhận hàng (COD)
                      </p>
                      <p className="text-xs text-pe-muted">
                        Bản demo chưa tích hợp cổng thanh toán trực tuyến.
                      </p>
                    </div>
                    <span
                      aria-hidden
                      className="grid size-5 shrink-0 place-items-center rounded-full bg-pe-teal text-white"
                    >
                      <Check className="size-3" />
                    </span>
                  </div>
                </div>
              </Card>
            )}

            {quickAddShelf}
          </div>

          {/* Cột phải sticky: Tóm tắt thanh toán kiểu web bán hàng */}
          <aside className="space-y-4 rounded-card border border-pe-border bg-white p-5 shadow-elevated lg:sticky lg:top-32">
            <h2 className="border-b border-pe-border pb-3 text-base font-bold text-pe-ink">
              Tóm tắt thanh toán
            </h2>

            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between text-pe-muted">
                <span>Tổng sản phẩm</span>
                <strong className="text-pe-ink tabular-nums">{totalCount} hộp</strong>
              </div>
              {rx.length > 0 && (
                <div className="flex justify-between text-pe-muted">
                  <span>Giữ tại quầy ({qtySum(rx)})</span>
                  <strong className="text-pe-ink tabular-nums">{money(rxTotal)}</strong>
                </div>
              )}
              {otc.length > 0 && (
                <div className="flex justify-between text-pe-muted">
                  <span>Giao tận nơi ({qtySum(otc)})</span>
                  <strong className="text-pe-ink tabular-nums">{money(otcTotal)}</strong>
                </div>
              )}
              <div className="flex justify-between text-pe-muted">
                <span>Phí vận chuyển</span>
                <strong className="text-pe-success">0đ</strong>
              </div>
              <p className="text-xs text-pe-muted">
                {otc.length > 0
                  ? "Miễn phí giao chuẩn (minh họa). Nhận tại quầy: 0đ."
                  : "Nhận trực tiếp tại nhà thuốc: 0đ."}
              </p>
              <div className="flex items-baseline justify-between border-t border-pe-border pt-3">
                <strong className="text-sm text-pe-ink">Tổng thanh toán</strong>
                <strong className="text-2xl font-bold text-pe-teal tabular-nums">
                  {money(rxTotal + otcTotal)}
                </strong>
              </div>
            </dl>

            <div className="space-y-2 rounded-xl bg-pe-tint p-3.5 text-xs text-pe-ink">
              <div className="flex items-start gap-2">
                <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-pe-teal" />
                <span>Quyền mua &amp; số lượng tối đa được kiểm tra lại theo đơn đã duyệt.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-pe-teal" />
                <span>Giá bán và tổng tiền được chốt từ hệ thống khi xác nhận.</span>
              </div>
            </div>

            <div className="grid gap-2.5">
              {rx.length > 0 && (
                <button
                  type="button"
                  className="btn btn-primary h-12 w-full justify-center rounded-full text-[15px] font-bold"
                  disabled={!shop}
                  onClick={() => handlePlace("pickup")}
                >
                  Yêu cầu giữ thuốc kê đơn
                </button>
              )}
              {otc.length > 0 && (
                <button
                  type="button"
                  className={
                    rx.length > 0
                      ? "btn btn-outline h-11 w-full justify-center rounded-full border-pe-teal text-sm font-bold text-pe-teal hover:bg-pe-teal hover:text-white"
                      : "btn btn-primary h-12 w-full justify-center rounded-full text-[15px] font-bold"
                  }
                  disabled={!address.trim()}
                  onClick={() => handlePlace("delivery")}
                >
                  Đặt giao thuốc không kê đơn
                </button>
              )}
            </div>

            <Link
              href="/medicines"
              className="block text-center text-xs font-semibold text-pe-teal hover:underline"
            >
              &larr; Tiếp tục chọn thuốc
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
