"use client";

import { images } from "@/assets/images";
import { Check, MessageSquareWarning } from "lucide-react";
import { useState } from "react";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, Card, Empty, Notice, PageHeader, RxBadge } from "@/components/ui";
import { PrescriptionPhoto } from "@/features/prescriptions/prescription-photo";
import { PROFILE, getMedicine } from "@/mocks";
import { useStore } from "@/store";
import type { Order, Prescription } from "@/types";
import { allergyHits, cx, dmy, duplicateIngredients } from "@/lib/utils";

type Entry = { kind: "rx"; id: string; rx: Prescription } | { kind: "order"; id: string; order: Order };

export function PharmacistQueue() {
  const { account, prescriptions, orders, cabinet, reviewPrescription, reviewOrder } = useStore();
  const queue: Entry[] = [
    ...prescriptions
      .filter((p) => p.status === "cho-duyet")
      .map((rx) => ({ kind: "rx" as const, id: rx.id, rx })),
    ...orders
      .filter((o) => o.status === "cho-duyet")
      .map((order) => ({ kind: "order" as const, id: order.id, order })),
  ];
  const [selected, setSelected] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [compared, setCompared] = useState(false);
  const cur = queue.find((q) => q.id === selected) ?? queue[0];
  const select = (id: string | null) => {
    setSelected(id);
    setNote("");
    setCompared(false);
  };

  const lines = !cur
    ? []
    : cur.kind === "rx"
      ? cur.rx.lines.map((l) => ({
          slug: l.slug,
          name: `${l.name} ${l.strength}`,
          detail: l.usage,
          qty: `${l.qty} ${l.unit}`,
        }))
      : cur.order.items.map((i) => ({
          slug: i.slug,
          name: getMedicine(i.slug)!.name,
          detail: getMedicine(i.slug)!.pack,
          qty: `${i.qty} hộp hoặc chai`,
        }));
  const isMine = cur?.kind === "order" || (cur?.kind === "rx" && cur.rx.mine);
  const allergies = cur?.kind === "rx" ? cur.rx.allergies : PROFILE.allergies;
  const allergy = [...new Set(lines.flatMap((l) => allergyHits(l.slug, allergies, l.name)))];
  const asUsing = lines.filter((l) => l.slug).map((l) => ({ slug: l.slug!, status: "dang-dung" as const }));
  const dup = duplicateIngredients([...(isMine ? cabinet : []), ...asUsing]).filter((d) =>
    lines.some((l) => getMedicine(l.slug)?.ingredients.includes(d.ingredient)),
  );
  const unknown = lines.filter((l) => !l.slug);
  const canApprove = compared && allergy.length === 0;

  function decide(ok: boolean) {
    if (!cur) return;
    if (cur.kind === "rx")
      reviewPrescription(
        cur.id,
        ok ? "da-duyet" : "can-bo-sung",
        note.trim() || "Đã đối chiếu với ảnh đơn gốc.",
      );
    else reviewOrder(cur.id, ok, note.trim() || undefined);
    select(null);
  }

  return (
    <>
      <PageHeader title="Hàng chờ duyệt" desc={`Còn ${queue.length} mục cần xem.`}>
        <div className="flex items-center gap-3">
          <SafeImage src={images.pharmacist_avatar} alt="" round className="size-14" sizes="56px" />
          <div>
            <p className="font-semibold">{account?.name}</p>
            <p className="text-brand-muted">Đang trực</p>
          </div>
        </div>
      </PageHeader>
      {!cur ? (
        <Empty title="Đã duyệt hết">
          <p>Đơn mới của người dùng sẽ hiện ở đây.</p>
        </Empty>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
          <ul className="grid gap-3">
            {queue.map((q) => (
              <li key={q.id}>
                <button
                  onClick={() => select(q.id)}
                  aria-pressed={q.id === cur.id}
                  className={cx(
                    "flex w-full items-center gap-4 rounded-card border-2 bg-white p-3 text-left shadow-soft",
                    q.id === cur.id ? "border-brand-teal" : "border-transparent hover:border-brand-line",
                  )}
                >
                  {q.kind === "rx" ? (
                    <PrescriptionPhoto imageId={q.rx.imageId} alt="" className="size-16" sizes="64px" />
                  ) : (
                    <SafeImage src={images.product_placeholder} alt="" className="size-16" sizes="64px" />
                  )}
                  <span className="min-w-0">
                    <strong className="block">{q.kind === "rx" ? q.rx.patient : PROFILE.name}</strong>
                    <span className="block text-brand-muted">
                      {q.kind === "rx" ? "Đơn thuốc" : "Đơn mua"} {q.id}
                    </span>
                    <span className="block text-sm text-brand-muted">
                      {q.kind === "rx" ? q.rx.sentAt : dmy(q.order.createdAt)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <Card>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-semibold">
                  {cur.kind === "rx" ? cur.rx.patient : PROFILE.name}
                </h2>
                <p className="text-brand-muted">
                  {cur.kind === "rx"
                    ? `Đơn ${cur.id}, ${cur.rx.doctor}, ${cur.rx.clinic}, kê ngày ${dmy(cur.rx.date)}`
                    : `Đơn mua ${cur.id}, giao đến ${cur.order.place}`}
                </p>
              </div>
              <Badge tone={allergies.length ? "coral" : "gray"}>
                {allergies.length ? `Dị ứng: ${allergies.join(", ")}` : "Không ghi dị ứng"}
              </Badge>
            </div>
            {cur.kind === "rx" && (
              <PrescriptionPhoto
                whole
                imageId={cur.rx.imageId}
                alt={`Ảnh đơn gốc ${cur.id}`}
                className={cx("mt-5", cur.rx.imageId ? "aspect-[4/3]" : "aspect-[3/2]")}
              />
            )}
            {cur.kind === "rx" && !cur.rx.imageId && (
              <p className="mt-2 text-brand-muted">
                Ảnh mẫu dùng chung, nội dung có thể khác các dòng bên dưới.
              </p>
            )}

            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left">
                <thead>
                  <tr className="border-b-2 border-brand-teal">
                    <th scope="col" className="py-2 pr-4">
                      Thuốc
                    </th>
                    <th scope="col" className="py-2 pr-4">
                      {cur.kind === "rx" ? "Cách dùng ghi trên đơn" : "Quy cách"}
                    </th>
                    <th scope="col" className="py-2">
                      Số lượng
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((l, i) => (
                    <tr key={i} className="border-b border-brand-line align-top">
                      <td className="py-3 pr-4 font-semibold">
                        {l.name}
                        <span className="mt-1 block font-normal">
                          {l.slug ? (
                            <RxBadge rx={getMedicine(l.slug)!.rx} />
                          ) : (
                            <Badge tone="gray">Chưa có trong danh mục</Badge>
                          )}
                        </span>
                      </td>
                      <td className="py-3 pr-4">{l.detail}</td>
                      <td className="py-3 whitespace-nowrap">{l.qty}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 grid gap-3">
              {allergy.length > 0 && (
                <Notice tone="coral" title={`Người bệnh dị ứng ${allergy.join(", ")}`}>
                  Không duyệt được. Liên hệ bác sĩ kê đơn và yêu cầu bổ sung.
                </Notice>
              )}
              {dup.map((d) => (
                <Notice key={d.ingredient} tone="peach" title={`Trùng hoạt chất ${d.ingredient}`}>
                  Có trong {d.names.join(" và ")}. Dặn người bệnh trước khi giao.
                </Notice>
              ))}
              {unknown.length > 0 && (
                <Notice tone="peach" title="Có thuốc ngoài danh mục">
                  {unknown.map((l) => l.name).join(", ")}. Hệ thống chỉ so được tên thuốc với dị ứng đã ghi,
                  không biết hoạt chất. Hãy tự kiểm tra các dòng này.
                </Notice>
              )}
              {!allergy.length && !dup.length && !unknown.length && (
                <Notice>
                  Không thấy trùng hoạt chất hay dị ứng đã ghi trong hồ sơ. Dược sĩ vẫn cần tự kiểm tra tương
                  tác.
                </Notice>
              )}
            </div>

            <label className="mt-5 flex cursor-pointer gap-3">
              <input
                type="checkbox"
                className="mt-0.5 size-5 shrink-0 accent-brand-teal"
                checked={compared}
                onChange={(e) => setCompared(e.target.checked)}
              />
              {cur.kind === "rx"
                ? "Tôi đã đối chiếu từng dòng với ảnh đơn gốc"
                : "Tôi đã xem số lượng và thuốc người mua đang dùng"}
            </label>
            <label className="mt-4 block">
              <span className="mb-1.5 block font-medium">Ghi chú cho người dùng</span>
              <textarea rows={2} className="field" value={note} onChange={(e) => setNote(e.target.value)} />
              <span className="mt-1 block text-sm text-brand-muted">
                Bắt buộc khi {cur.kind === "rx" ? "yêu cầu bổ sung" : "từ chối"}.
              </span>
            </label>
            <div className="mt-5 flex flex-wrap gap-3">
              <button className="btn btn-teal" disabled={!canApprove} onClick={() => decide(true)}>
                <Check aria-hidden className="size-5" /> Duyệt đơn
              </button>
              <button className="btn btn-outline" disabled={!note.trim()} onClick={() => decide(false)}>
                <MessageSquareWarning aria-hidden className="size-5" />{" "}
                {cur.kind === "rx" ? "Yêu cầu bổ sung" : "Từ chối"}
              </button>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
