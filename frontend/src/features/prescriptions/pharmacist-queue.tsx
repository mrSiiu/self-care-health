"use client";

import { images } from "@/assets/images";
import { Check, MessageSquareWarning } from "@/components/ui/icons";
import { useState } from "react";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, Card, Empty, Notice, PageHeader, RxBadge } from "@/components/ui";
import { PrescriptionPhoto } from "@/features/prescriptions/prescription-photo";
import { getMedicine } from "@/mocks";
import { ApiPharmacistWorkspace } from "@/features/prescriptions/api-pharmacist-workspace";
import { useStore } from "@/store";
import { allergyHits, cx, dmy, duplicateIngredients } from "@/lib/utils";

export function PharmacistQueue() {
  const { authMode, apiToken } = useStore();
  if (authMode === "api" && apiToken) {
    return <ApiPharmacistWorkspace token={apiToken} />;
  }
  return <DemoPharmacistQueue />;
}

function DemoPharmacistQueue() {
  const { account, prescriptions, cabinet, reviewPrescription } = useStore();
  const queue = prescriptions.filter((p) => p.status === "cho-duyet");
  const [selected, setSelected] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [compared, setCompared] = useState(false);
  const cur = queue.find((q) => q.id === selected) ?? queue[0];
  const select = (id: string | null) => {
    setSelected(id);
    setNote("");
    setCompared(false);
  };

  const lines = (cur?.lines ?? []).map((l) => ({
    slug: l.slug,
    name: `${l.name} ${l.strength}`,
    detail: l.usage,
    qty: `${l.qty} ${l.unit}`,
  }));
  const isMine = !!cur?.mine;
  const allergies = cur?.allergies ?? [];
  const allergy = [...new Set(lines.flatMap((l) => allergyHits(l.slug, allergies, l.name)))];
  const asUsing = lines.filter((l) => l.slug).map((l) => ({ slug: l.slug!, status: "dang-dung" as const }));
  const dup = duplicateIngredients([...(isMine ? cabinet : []), ...asUsing]).filter((d) =>
    lines.some((l) => getMedicine(l.slug)?.ingredients.includes(d.ingredient)),
  );
  const unknown = lines.filter((l) => !l.slug);
  const canApprove = compared && allergy.length === 0;

  function decide(ok: boolean) {
    if (!cur) return;
    reviewPrescription(
      cur.id,
      ok ? "da-duyet" : "can-bo-sung",
      note.trim() || "Đã đối chiếu với ảnh đơn gốc.",
    );
    select(null);
  }

  return (
    <>
      <PageHeader title="Hàng chờ duyệt" desc={`Còn ${queue.length} mục cần xem.`}>
        <div className="flex items-center gap-3">
          <SafeImage src={images.pharmacist_avatar} alt="" round className="size-14" sizes="56px" />
          <div>
            <p className="font-semibold">{account?.name}</p>
            <p className="text-pe-muted">Đang trực</p>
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
                    "flex w-full items-center gap-4 rounded-card border-2 bg-white p-3 text-left shadow-card",
                    q.id === cur.id ? "border-pe-teal" : "border-transparent hover:border-pe-border",
                  )}
                >
                  <PrescriptionPhoto imageId={q.imageId} alt="" className="size-16" sizes="64px" />
                  <span className="min-w-0">
                    <strong className="block">{q.patient}</strong>
                    <span className="block text-pe-muted">Đơn thuốc {q.id}</span>
                    <span className="block text-sm text-pe-muted">{q.sentAt}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <Card>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-semibold">{cur.patient}</h2>
                <p className="text-pe-muted">
                  Đơn {cur.id}, {cur.doctor}, {cur.clinic}, kê ngày {dmy(cur.date)}
                </p>
              </div>
              <Badge tone={allergies.length ? "danger" : "gray"}>
                {allergies.length ? `Dị ứng: ${allergies.join(", ")}` : "Không ghi dị ứng"}
              </Badge>
            </div>
            <PrescriptionPhoto
              whole
              imageId={cur.imageId}
              alt={`Ảnh đơn gốc ${cur.id}`}
              className={cx("mt-5", cur.imageId ? "aspect-[4/3]" : "aspect-[3/2]")}
            />
            {!cur.imageId && (
              <p className="mt-2 text-pe-muted">
                Ảnh mẫu dùng chung, nội dung có thể khác các dòng bên dưới.
              </p>
            )}

            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left">
                <thead>
                  <tr className="border-b-2 border-pe-teal">
                    <th scope="col" className="py-2 pr-4">
                      Thuốc
                    </th>
                    <th scope="col" className="py-2 pr-4">
                      Cách dùng ghi trên đơn
                    </th>
                    <th scope="col" className="py-2">
                      Số lượng
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((l, i) => (
                    <tr key={i} className="border-b border-pe-border align-top">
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
                <Notice tone="danger" title={`Người bệnh dị ứng ${allergy.join(", ")}`}>
                  Không duyệt được. Liên hệ bác sĩ kê đơn và yêu cầu bổ sung.
                </Notice>
              )}
              {dup.map((d) => (
                <Notice key={d.ingredient} tone="amber" title={`Trùng hoạt chất ${d.ingredient}`}>
                  Có trong {d.names.join(" và ")}. Dặn người bệnh trước khi giao.
                </Notice>
              ))}
              {unknown.length > 0 && (
                <Notice tone="amber" title="Có thuốc ngoài danh mục">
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
                className="mt-0.5 size-5 shrink-0 accent-pe-teal"
                checked={compared}
                onChange={(e) => setCompared(e.target.checked)}
              />
              Tôi đã đối chiếu từng dòng với ảnh đơn gốc
            </label>
            <label className="mt-4 block">
              <span className="mb-1.5 block font-medium">Ghi chú cho người dùng</span>
              <textarea rows={2} className="field" value={note} onChange={(e) => setNote(e.target.value)} />
              <span className="mt-1 block text-sm text-pe-muted">Bắt buộc khi yêu cầu bổ sung.</span>
            </label>
            <div className="mt-5 flex flex-wrap gap-3">
              <button className="btn btn-teal" disabled={!canApprove} onClick={() => decide(true)}>
                <Check aria-hidden className="size-5" /> Duyệt đơn
              </button>
              <button className="btn btn-outline" disabled={!note.trim()} onClick={() => decide(false)}>
                <MessageSquareWarning aria-hidden className="size-5" /> Yêu cầu bổ sung
              </button>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
