"use client";

import { images } from "@/assets/images";
import Link from "next/link";
import { Bell, Check, ScanLine } from "@/components/ui/icons";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, Card, Notice, PageHeader, RxStatusBadge } from "@/components/ui";
import { DEMO_TODAY, PROFILE, getMedicine } from "@/mocks";
import { useStore } from "@/store";
import { dmy, duplicateIngredients } from "@/lib/utils";

export function Overview() {
  const { reminders, prescriptions, cabinet, patch } = useStore();
  const today = reminders.filter((r) => r.on).sort((a, b) => a.time.localeCompare(b.time));
  const next = today.find((r) => r.today === "pending");
  const mine = prescriptions.filter((p) => p.mine);
  const pending = mine.find((p) => p.status !== "approved");
  const low = cabinet.filter((c) => c.status === "in_use" && c.perDay > 0 && c.left / c.perDay <= 7);
  const dup = duplicateIngredients(cabinet);

  return (
    <>
      <PageHeader
        title={`Chào ${PROFILE.name.split(" ").pop()}`}
        desc={`Hôm nay ${dmy(DEMO_TODAY)}. ${next ? `Lần uống tiếp theo lúc ${next.time}.` : today.length ? "Bạn đã xong lịch thuốc hôm nay." : "Chưa có lịch nhắc nào đang bật."}`}
      >
        <Link href="/submit-prescription" className="btn btn-primary">
          <ScanLine aria-hidden className="size-5" /> Gửi đơn thuốc
        </Link>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Thuốc hôm nay</h2>
            <Link href="/reminders" className="link">
              Sửa lịch nhắc
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-pe-border">
            {today.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 py-4">
                <span className="w-16 text-2xl font-bold text-pe-teal tabular-nums">{r.time}</span>
                <div className="min-w-0 flex-1 basis-40">
                  <p className="font-semibold">{getMedicine(r.slug)?.name}</p>
                  <p className="text-pe-muted">{r.usage}</p>
                </div>
                {r.today === "taken" ? (
                  <Badge tone="teal" icon={Check}>
                    Đã uống
                  </Badge>
                ) : r.today === "skipped" ? (
                  <Badge>Đã bỏ qua</Badge>
                ) : (
                  <button
                    className="btn btn-teal"
                    onClick={() =>
                      patch((s) => ({
                        reminders: s.reminders.map((x) => (x.id === r.id ? { ...x, today: "taken" } : x)),
                      }))
                    }
                  >
                    Đã uống
                  </button>
                )}
              </li>
            ))}
            {!today.length && <li className="py-6 text-pe-muted">Chưa có lịch nhắc nào đang bật.</li>}
          </ul>
        </Card>

        <div className="grid content-start gap-6">
          {pending && (
            <Card>
              <h2 className="text-xl font-semibold">Đơn đang chờ</h2>
              <div className="mt-4 flex items-center gap-4">
                <SafeImage
                  src={images.pharmacist_avatar}
                  alt="Dược sĩ Hoàng Mai Chi"
                  round
                  className="size-16"
                  sizes="64px"
                />
                <div>
                  <p className="font-semibold">Đơn {pending.id}</p>
                  <p className="text-pe-muted">DS. Hoàng Mai Chi phụ trách</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <RxStatusBadge status={pending.status} />
                <Link href="/prescriptions" className="link">
                  Xem đơn
                </Link>
              </div>
              {pending.note && <p className="mt-3 text-pe-muted">{pending.note}</p>}
            </Card>
          )}
          <div className="overflow-hidden rounded-card border border-pe-border/70 bg-white shadow-card">
            <SafeImage
              src={images.cabinet_organizer}
              alt="Hộp chia thuốc theo ngày trong tuần"
              bleed
              className="aspect-[2/1]"
              sizes="400px"
            />
            <div className="p-5 sm:p-6">
              <h2 className="text-xl font-semibold">Tủ thuốc</h2>
              <p className="mt-1 text-pe-muted">
                {cabinet.length} loại, {cabinet.filter((c) => c.status === "in_use").length} loại đang dùng
              </p>
              <Link href="/cabinet" className="link mt-3 inline-block">
                Mở tủ thuốc
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {low.map((c) => (
          <Notice
            key={c.id}
            tone="amber"
            title={`${getMedicine(c.slug)?.name} còn đủ ${Math.floor(c.left / c.perDay)} ngày`}
          >
            <Link href="/refills" className="link">
              Xem cách mua thêm
            </Link>
          </Notice>
        ))}
        {dup.map((d) => (
          <Notice key={d.ingredient} tone="danger" title={`Trùng hoạt chất ${d.ingredient}`}>
            {d.names.join(" và ")}. Hỏi dược sĩ trước khi uống cả hai.
          </Notice>
        ))}
        {!today.length && (
          <Notice title="Chưa có lịch nhắc">
            <Link href="/reminders" className="link">
              <Bell aria-hidden className="mr-1 inline size-4" />
              Tạo lịch nhắc
            </Link>
          </Notice>
        )}
      </div>
    </>
  );
}
