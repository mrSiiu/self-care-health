"use client";

import Link from "next/link";
import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";
import { ScanLine } from "@/components/ui/icons";
import { useState } from "react";
import { BuyButton } from "@/features/medicines/buy-button";
import { PrescriptionPhoto } from "@/features/prescriptions/prescription-photo";
import { Card, Empty, Notice, PageHeader, RxStatusBadge } from "@/components/ui";
import { getMedicine } from "@/mocks";
import { ApiWallet } from "@/features/prescriptions/api-wallet";
import { useStore } from "@/store";
import type { RxStatus } from "@/types";
import { cx, dmy } from "@/lib/utils";

const TABS: { id: RxStatus | "tat-ca"; label: string }[] = [
  { id: "tat-ca", label: "Tất cả" },
  { id: "pending_review", label: "Chờ duyệt" },
  { id: "approved", label: "Đã duyệt" },
  { id: "needs_revision", label: "Cần bổ sung" },
];

export function Wallet() {
  const { authMode, apiToken } = useStore();
  if (authMode === "api" && apiToken) {
    return <ApiWallet token={apiToken} />;
  }
  return <DemoWallet />;
}

function DemoWallet() {
  const { prescriptions } = useStore();
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("tat-ca");
  const list = prescriptions.filter((p) => p.mine && (tab === "tat-ca" || p.status === tab));

  return (
    <>
      <PageHeader
        title="Ví đơn thuốc"
        desc="Mọi đơn bạn đã gửi, kèm ảnh gốc để đưa bác sĩ hoặc dược sĩ xem khi cần."
      >
        <Link href="/submit-prescription" className="btn btn-primary">
          <ScanLine aria-hidden className="size-5" /> Gửi đơn mới
        </Link>
      </PageHeader>
      <div
        className="mb-6 flex flex-wrap gap-2 rounded-card border border-pe-border bg-white p-2 shadow-card"
        role="tablist"
        aria-label="Lọc theo trạng thái"
      >
        {TABS.map((t) => {
          const active = tab === t.id;
          const count = prescriptions.filter((p) => p.mine && (t.id === "tat-ca" || p.status === t.id)).length;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={cx(
                "inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors",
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
                {count}
              </span>
            </button>
          );
        })}
      </div>
      {!list.length && (
        <Empty title="Chưa có đơn nào ở mục này">
          <p>Gửi ảnh đơn thuốc để dược sĩ duyệt.</p>
        </Empty>
      )}
      <div className="grid gap-6">
        {list.map((p) => (
          <Card key={p.id} className="grid gap-6 md:grid-cols-[220px_1fr]">
            {p.kind === "pharmacist_note" ? (
              <SafeImage
                src={images.pharmacist_avatar}
                alt=""
                className="aspect-[4/3] self-start"
                sizes="220px"
              />
            ) : (
              <PrescriptionPhoto
                imageId={p.imageId}
                alt={`Ảnh đơn ${p.id}`}
                className="aspect-[4/3] self-start"
                sizes="220px"
              />
            )}
            <div>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold">
                    {p.kind === "pharmacist_note" ? "Phiếu dược sĩ" : "Đơn"} {p.id}
                  </h2>
                  <p className="text-pe-muted">
                    {p.doctor}, {p.clinic}. {p.kind === "pharmacist_note" ? "Lập" : "Kê"} ngày {dmy(p.date)}.
                  </p>
                </div>
                <RxStatusBadge status={p.status} />
              </div>
              {p.note && (
                <div className="mt-4">
                  <Notice tone={p.status === "needs_revision" ? "danger" : "teal"} title="Dược sĩ ghi chú">
                    {p.note}
                  </Notice>
                </div>
              )}
              <ul className="mt-4 divide-y divide-pe-border border-t border-pe-border">
                {p.lines.map((l, i) => {
                  const med = getMedicine(l.slug);
                  return (
                    <li key={i} className="flex flex-wrap items-center justify-between gap-3 py-4">
                      <div className="min-w-0 flex-1 basis-60">
                        <p className="font-semibold">
                          {l.name} {l.strength}
                        </p>
                        <p className="text-pe-muted">
                          {l.usage}. Số lượng {l.qty} {l.unit}.
                        </p>
                      </div>
                      {p.status === "approved" &&
                        (med ? (
                          <BuyButton med={med} />
                        ) : (
                          <span className="text-pe-muted">Chưa có trong danh mục</span>
                        ))}
                    </li>
                  );
                })}
              </ul>
              {p.status === "needs_revision" && (
                <Link href="/submit-prescription" className="btn btn-primary mt-2">
                  Gửi lại đơn
                </Link>
              )}
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
