"use client";

import { images } from "@/assets/images";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { SafeImage } from "@/components/media/safe-image";
import { Card, Empty, Field, Notice, PageHeader } from "@/components/ui";
import { PHARMACIES, PROFILE, getMedicine } from "@/mocks";
import { useStore } from "@/store";
import { cartProblem, maxQty } from "@/store/rules";
import type { CartItem } from "@/types";
import { money } from "@/lib/utils";

export function Cart() {
  const { state, cart, setQty, placeOrder } = useStore();
  const [shopId, setShopId] = useState("");
  const [address, setAddress] = useState(PROFILE.address);
  const [done, setDone] = useState(false);
  const items = cart.filter((i) => getMedicine(i.slug));
  // Xét lại từng món: đơn có thể đã hết hạn hoặc hết lượt mua sau khi thêm vào giỏ
  const problems = items.flatMap((i) => {
    const reason = cartProblem(state, i);
    return reason ? [{ ...i, reason }] : [];
  });
  const valid = items.filter((i) => cartProblem(state, i) === null);
  const rx = valid.filter((i) => getMedicine(i.slug)!.rx);
  const otc = valid.filter((i) => !getMedicine(i.slug)!.rx);
  const sum = (l: CartItem[]) => l.reduce((n, i) => n + i.qty * getMedicine(i.slug)!.price, 0);
  const shops = PHARMACIES.filter((p) => rx.every((i) => p.stock.includes(i.slug)));
  const shop = shops.find((p) => p.id === shopId) ?? shops[0];

  const lines = (list: CartItem[]) => (
    <ul className="divide-y divide-brand-line">
      {list.map((i) => {
        const med = getMedicine(i.slug)!;
        const max = maxQty(state, i.slug);
        return (
          <li key={i.slug} className="flex flex-wrap items-center gap-4 py-4">
            <SafeImage src={images.product_placeholder} alt="" className="size-16" sizes="64px" />
            <div className="min-w-0 flex-1 basis-44">
              <p className="font-semibold">{med.name}</p>
              <p className="text-brand-muted">
                {med.pack}, {money(med.price)}
              </p>
              <p className="text-brand-muted">Đơn đã duyệt cho mua tối đa {max}</p>
            </div>
            <div className="flex items-center rounded-field border border-[#8ba09e]">
              <button
                aria-label={`Bớt ${med.name}`}
                className="grid size-11 place-items-center"
                onClick={() => setQty(i.slug, i.qty - 1)}
              >
                <Minus aria-hidden className="size-4" />
              </button>
              <span className="w-8 text-center font-semibold tabular-nums">{i.qty}</span>
              <button
                aria-label={`Thêm ${med.name}`}
                disabled={i.qty >= max}
                className="grid size-11 place-items-center disabled:opacity-35"
                onClick={() => setQty(i.slug, i.qty + 1)}
              >
                <Plus aria-hidden className="size-4" />
              </button>
            </div>
            <p className="w-28 text-right font-semibold tabular-nums">{money(i.qty * med.price)}</p>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <PageHeader
        title="Giỏ hàng"
        desc="Thuốc kê đơn nhận và trả tiền tại nhà thuốc. Thuốc không kê đơn đã duyệt được giao tận nơi."
      />
      {done && (
        <div className="mb-6">
          <Notice title="Đã gửi đơn hàng">
            Theo dõi trạng thái ở{" "}
            <Link href="/don-cua-toi" className="link">
              Đơn của tôi
            </Link>
            .
          </Notice>
        </div>
      )}
      {!items.length ? (
        <Empty title="Giỏ hàng đang trống">
          <Link href="/tra-cuu" className="btn btn-teal mt-4">
            Tra cứu thuốc
          </Link>
        </Empty>
      ) : (
        <div className="grid gap-6">
          {problems.length > 0 && (
            <Card>
              <h2 className="text-xl font-semibold">Chưa đặt được</h2>
              <ul className="divide-y divide-brand-line">
                {problems.map((i) => {
                  const med = getMedicine(i.slug)!;
                  const max = maxQty(state, i.slug);
                  return (
                    <li key={i.slug} className="flex flex-wrap items-center gap-4 py-4">
                      <div className="min-w-0 flex-1 basis-56">
                        <p className="font-semibold">
                          {i.qty} × {med.name}
                        </p>
                        <p className="text-brand-coral-dark">{i.reason}</p>
                      </div>
                      {max > 0 && (
                        <button className="btn btn-outline" onClick={() => setQty(i.slug, max)}>
                          Giảm còn {max}
                        </button>
                      )}
                      <button className="btn btn-outline" onClick={() => setQty(i.slug, 0)}>
                        <Trash2 aria-hidden className="size-5" /> Bỏ khỏi giỏ
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
          {rx.length > 0 && (
            <Card className="grid gap-6 lg:grid-cols-[240px_1fr]">
              <SafeImage
                src={images.pharmacy_storefront}
                alt="Mặt tiền nhà thuốc sáng đèn"
                className="aspect-[4/3] self-start lg:aspect-square"
                sizes="240px"
              />
              <div>
                <h2 className="text-xl font-semibold">Giữ tại nhà thuốc</h2>
                <p className="text-brand-muted">Thuốc kê đơn. Mang đơn gốc khi đến nhận.</p>
                {lines(rx)}
                {shop ? (
                  <Field label="Nhà thuốc nhận">
                    <select className="field" value={shop.id} onChange={(e) => setShopId(e.target.value)}>
                      {shops.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}, cách {p.distanceKm.toLocaleString("vi-VN")} km
                        </option>
                      ))}
                    </select>
                  </Field>
                ) : (
                  <Notice tone="peach" title="Không nhà thuốc nào có đủ các thuốc này">
                    Bớt một thuốc để đặt giữ ở từng nhà thuốc.
                  </Notice>
                )}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                  <p className="text-lg">
                    Trả tại quầy <strong>{money(sum(rx))}</strong>
                  </p>
                  <button
                    className="btn btn-primary"
                    disabled={!shop}
                    onClick={() => {
                      setDone(placeOrder("giu", shop!.name));
                    }}
                  >
                    Yêu cầu giữ thuốc
                  </button>
                </div>
              </div>
            </Card>
          )}
          {otc.length > 0 && (
            <Card className="grid gap-6 lg:grid-cols-[240px_1fr]">
              <SafeImage
                src={images.step_pickup}
                alt="Túi thuốc đóng gói sẵn sàng giao"
                className="aspect-[4/3] self-start lg:aspect-square"
                sizes="240px"
              />
              <div>
                <h2 className="text-xl font-semibold">Giao tận nơi</h2>
                <p className="text-brand-muted">Thuốc không kê đơn, đã được duyệt.</p>
                {lines(otc)}
                <Field label="Địa chỉ nhận">
                  <input className="field" value={address} onChange={(e) => setAddress(e.target.value)} />
                </Field>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                  <p className="text-lg">
                    Trả khi nhận <strong>{money(sum(otc))}</strong>
                  </p>
                  <button
                    className="btn btn-primary"
                    disabled={!address.trim()}
                    onClick={() => {
                      setDone(placeOrder("giao", address.trim()));
                    }}
                  >
                    Đặt giao thuốc
                  </button>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}
    </>
  );
}
