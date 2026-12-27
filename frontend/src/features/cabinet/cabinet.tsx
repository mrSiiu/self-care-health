"use client";

import { images } from "@/assets/images";
import { Pause, Play, Plus, Trash2 } from "@/components/ui/icons";
import { useState } from "react";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, Banner, Card, Empty, Field, Notice } from "@/components/ui";
import { MEDICINES, PROFILE, getMedicine } from "@/mocks";
import { newId } from "@/lib/id";
import { useStore } from "@/store";
import type { CabinetItem } from "@/types";
import { allergyHits, daysFromToday, dmy, duplicateIngredients } from "@/lib/utils";

export function Cabinet() {
  const { cabinet, patch, notify } = useStore();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({
    slug: MEDICINES[0].slug,
    left: "10",
    perDay: "0",
    expiry: "2027-12-31",
    status: "du-tru" as CabinetItem["status"],
  });
  const dup = duplicateIngredients(cabinet);
  const formDup = duplicateIngredients([...cabinet, form]).filter((d) =>
    getMedicine(form.slug)!.ingredients.includes(d.ingredient),
  );
  const formAllergy = allergyHits(form.slug, PROFILE.allergies);

  function add(e: React.FormEvent) {
    e.preventDefault();
    patch((s) => ({
      cabinet: [
        ...s.cabinet,
        {
          id: newId("t"),
          slug: form.slug,
          status: form.status,
          left: Number(form.left),
          perDay: Number(form.perDay),
          expiry: form.expiry,
        },
      ],
    }));
    notify(`Đã thêm ${getMedicine(form.slug)?.name} vào tủ`);
    setAdding(false);
  }

  const section = (status: CabinetItem["status"], title: string) => {
    const list = cabinet.filter((c) => c.status === status);
    return (
      <section>
        <h2 className="mb-4 text-2xl font-semibold">
          {title} <span className="font-normal text-pe-muted">({list.length})</span>
        </h2>
        {!list.length && <Empty title="Chưa có thuốc ở mục này" />}
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((c) => {
            const med = getMedicine(c.slug)!;
            const exp = daysFromToday(c.expiry);
            const allergy = allergyHits(c.slug, PROFILE.allergies);
            return (
              <Card key={c.id} className="flex gap-4 !p-4">
                <SafeImage src={images.product_placeholder} alt="" className="size-24" sizes="96px" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-lg font-semibold">{med.name}</h3>
                    <button
                      className="-mt-1 grid size-10 shrink-0 place-items-center rounded-field text-pe-muted hover:bg-pe-teal-soft"
                      aria-label={`Bỏ ${med.name} khỏi tủ`}
                      onClick={() => {
                        patch((s) => ({ cabinet: s.cabinet.filter((x) => x.id !== c.id) }));
                        notify(`Đã bỏ ${med.name} khỏi tủ`);
                      }}
                    >
                      <Trash2 aria-hidden className="size-5" />
                    </button>
                  </div>
                  <p className="text-pe-muted">Hoạt chất: {med.ingredients.join(", ")}</p>
                  <p>
                    Còn {c.left} {med.unit}
                    {c.perDay > 0 && c.status === "dang-dung"
                      ? `, đủ ${Math.floor(c.left / c.perDay)} ngày`
                      : ""}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {exp < 0 ? (
                      <Badge tone="danger">Đã hết hạn {dmy(c.expiry)}</Badge>
                    ) : exp <= 30 ? (
                      <Badge tone="amber">Hết hạn sau {exp} ngày</Badge>
                    ) : (
                      <Badge>Hạn dùng {dmy(c.expiry)}</Badge>
                    )}
                    {allergy.length > 0 && <Badge tone="danger">Bạn dị ứng {allergy.join(", ")}</Badge>}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1">
                    <button
                      className="btn btn-quiet -ml-3"
                      onClick={() =>
                        patch((s) => ({
                          cabinet: s.cabinet.map((x) =>
                            x.id === c.id
                              ? { ...x, status: status === "dang-dung" ? "du-tru" : "dang-dung" }
                              : x,
                          ),
                        }))
                      }
                    >
                      {status === "dang-dung" ? (
                        <>
                          <Pause aria-hidden className="size-5" /> Chuyển sang dự trữ
                        </>
                      ) : (
                        <>
                          <Play aria-hidden className="size-5" /> Bắt đầu dùng
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <>
      <Banner
        title="Tủ thuốc"
        desc="Biết mình còn gì, khi nào hết hạn và thuốc nào đang trùng hoạt chất."
        image={images.cabinet_organizer}
        alt="Hộp chia thuốc theo ngày trong tuần"
      >
        <button className="btn btn-primary" aria-expanded={adding} onClick={() => setAdding((v) => !v)}>
          <Plus aria-hidden className="size-5" /> Thêm thuốc vào tủ
        </button>
      </Banner>

      {adding && (
        <Card className="mb-8">
          <form onSubmit={add}>
            <h2 className="text-xl font-semibold">Thêm thuốc vào tủ</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Field label="Thuốc" className="lg:col-span-2">
                <select
                  className="field"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                >
                  {MEDICINES.map((m) => (
                    <option key={m.slug} value={m.slug}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Số lượng còn">
                <input
                  required
                  type="number"
                  min={1}
                  className="field"
                  value={form.left}
                  onChange={(e) => setForm({ ...form, left: e.target.value })}
                />
              </Field>
              <Field label="Dùng mỗi ngày" hint="Theo đơn. Ghi 0 nếu chỉ dùng khi cần.">
                <input
                  required
                  type="number"
                  min={0}
                  className="field"
                  value={form.perDay}
                  onChange={(e) => setForm({ ...form, perDay: e.target.value })}
                />
              </Field>
              <Field label="Hạn dùng">
                <input
                  required
                  type="date"
                  className="field"
                  value={form.expiry}
                  onChange={(e) => setForm({ ...form, expiry: e.target.value })}
                />
              </Field>
              <Field label="Trạng thái" className="lg:col-span-2">
                <select
                  className="field"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as CabinetItem["status"] })}
                >
                  <option value="du-tru">Dự trữ</option>
                  <option value="dang-dung">Đang dùng</option>
                </select>
              </Field>
            </div>
            <div className="mt-4 grid gap-3">
              {formDup.map((d) => (
                <Notice key={d.ingredient} tone="danger" title={`Trùng hoạt chất ${d.ingredient}`}>
                  {d.names.join(" và ")} cùng chứa chất này. Hỏi dược sĩ trước khi dùng cả hai.
                </Notice>
              ))}
              {formAllergy.length > 0 && (
                <Notice tone="danger" title={`Hồ sơ của bạn ghi dị ứng ${formAllergy.join(", ")}`}>
                  Chưa dùng thuốc này khi chưa hỏi bác sĩ.
                </Notice>
              )}
            </div>
            <div className="mt-5 flex gap-3">
              <button className="btn btn-primary">
                {formDup.length || formAllergy.length ? "Đã hiểu, vẫn thêm" : "Thêm vào tủ"}
              </button>
              <button type="button" className="btn btn-outline" onClick={() => setAdding(false)}>
                Hủy
              </button>
            </div>
          </form>
        </Card>
      )}

      {dup.length > 0 && (
        <div className="mb-8 grid gap-3">
          {dup.map((d) => (
            <Notice key={d.ingredient} tone="danger" title={`Trùng hoạt chất ${d.ingredient}`}>
              {d.names.join(" và ")} đang dùng cùng lúc. Uống cả hai có thể quá liều, hãy hỏi dược sĩ trước.
            </Notice>
          ))}
        </div>
      )}
      <div className="grid gap-10">
        {section("dang-dung", "Đang dùng")}
        {section("du-tru", "Dự trữ")}
      </div>
    </>
  );
}
