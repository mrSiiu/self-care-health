"use client";

import { images } from "@/assets/images";
import Link from "next/link";
import { SafeImage } from "@/components/media/safe-image";
import { Card, Empty, Notice, OrderStatusBadge, PageHeader } from "@/components/ui";
import { getMedicine } from "@/mocks";
import { useStore } from "@/store";
import { dmy, money } from "@/lib/utils";

export function Orders() {
  const { orders } = useStore();
  return (
    <>
      <PageHeader title="Đơn của tôi" desc="Đơn giao tận nơi và thuốc đang giữ tại nhà thuốc." />
      {!orders.length && <Empty title="Bạn chưa đặt đơn nào" />}
      <div className="grid gap-6">
        {orders.map((o) => (
          <Card key={o.id} className="grid gap-6 md:grid-cols-[200px_1fr]">
            <SafeImage
              src={o.method === "giao" ? images.step_pickup : images.pharmacy_storefront}
              alt=""
              className="aspect-[4/3] self-start"
              sizes="200px"
            />
            <div>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold">
                    {o.method === "giao" ? "Giao tận nơi" : "Giữ tại nhà thuốc"}
                  </h2>
                  <p className="text-brand-muted">
                    Đơn {o.id}, đặt ngày {dmy(o.createdAt)}, theo {o.prescriptionId}
                  </p>
                </div>
                <OrderStatusBadge status={o.status} />
              </div>
              <ul className="mt-4 space-y-1">
                {o.items.map((i) => (
                  <li key={i.slug}>
                    {i.qty} × {getMedicine(i.slug)?.name}, {getMedicine(i.slug)?.pack.toLowerCase()}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-brand-muted">
                {o.method === "giao" ? "Giao đến" : "Nhận tại"}: {o.place}
              </p>
              <p className="mt-2 font-semibold">
                {money(o.items.reduce((n, i) => n + i.qty * (getMedicine(i.slug)?.price ?? 0), 0))}
              </p>
              {o.note && (
                <div className="mt-4">
                  <Notice tone={o.status === "da-huy" ? "coral" : "teal"} title="Dược sĩ ghi chú">
                    {o.note}
                  </Notice>
                </div>
              )}
              {o.status !== "hoan-thanh" && o.status !== "da-huy" && (
                <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-brand-line pt-4">
                  <SafeImage src={images.pharmacist_avatar} alt="" round className="size-12" sizes="48px" />
                  <p className="flex-1 basis-40">DS. Hoàng Mai Chi phụ trách đơn này</p>
                  <Link href="/tu-van" className="btn btn-outline">
                    Nhắn dược sĩ
                  </Link>
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
