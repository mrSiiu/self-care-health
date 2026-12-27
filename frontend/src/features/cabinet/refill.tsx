"use client";

import { images } from "@/assets/images";
import { CalendarPlus, Trash2 } from "lucide-react";
import { useState } from "react";
import { BuyButton } from "@/features/medicines/buy-button";
import { SafeImage } from "@/components/media/safe-image";
import { Banner, Card, Empty, Field, Notice, Toggle } from "@/components/ui";
import { DEMO_TODAY, getMedicine } from "@/mocks";
import { newId } from "@/lib/id";
import { useStore } from "@/store";
import { maxQty, purchaseAction } from "@/store/rules";
import { addDays, cx, daysFromToday, dmy } from "@/lib/utils";

export function Refill() {
  const { state, cabinet, appointments, patch, notify } = useStore();
  const [form, setForm] = useState({ place: "", reason: "", date: "" });
  const list = cabinet
    .filter((c) => c.status === "dang-dung" && c.perDay > 0)
    .map((c) => ({ ...c, med: getMedicine(c.slug)!, days: Math.floor(c.left / c.perDay) }))
    .sort((a, b) => a.days - b.days);

  function add(e: React.FormEvent) {
    e.preventDefault();
    patch((s) => ({ appointments: [...s.appointments, { id: newId("k"), ...form, remind: true }] }));
    notify("Đã thêm lịch tái khám");
    setForm({ place: "", reason: "", date: "" });
  }

  return (
    <>
      <Banner
        title="Sắp hết và tái khám"
        desc="Số ngày còn lại tính từ số thuốc trong tủ và cách dùng theo đơn."
        image={images.cabinet_organizer}
        alt="Hộp chia thuốc theo ngày trong tuần"
      />
      <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section>
          <h2 className="mb-4 text-2xl font-semibold">Thuốc dùng hằng ngày</h2>
          {!list.length && (
            <Empty title="Không có thuốc dùng hằng ngày">
              <p>Ghi số lượng dùng mỗi ngày trong tủ thuốc để xem mục này.</p>
            </Empty>
          )}
          <div className="grid gap-4">
            {list.map((c) => {
              const packs = maxQty(state, c.slug);
              const action = purchaseAction(state, c.slug, true);
              return (
                <Card key={c.id} className="flex flex-wrap items-center gap-5 !p-5">
                  <SafeImage src={images.product_placeholder} alt="" className="size-20" sizes="80px" />
                  <div className="min-w-0 flex-1 basis-56">
                    <h3 className="text-lg font-semibold">{c.med.name}</h3>
                    <p>
                      Còn đủ{" "}
                      <strong className={cx(c.days <= 7 && "text-brand-coral-dark")}>{c.days} ngày</strong>,
                      đến {dmy(addDays(DEMO_TODAY, c.days))}
                    </p>
                    <div aria-hidden className="mt-2 flex gap-1">
                      {Array.from({ length: 14 }, (_, i) => (
                        <span
                          key={i}
                          className={cx(
                            "h-2 flex-1 rounded-full",
                            i < c.days ? (c.days <= 7 ? "bg-brand-coral" : "bg-brand-teal") : "bg-brand-line",
                          )}
                        />
                      ))}
                    </div>
                    <p className="mt-2 text-brand-muted">
                      {packs > 0
                        ? `Đơn đã duyệt còn mua được ${packs}`
                        : action === "GAP_DUOC_SI"
                          ? "Cần dược sĩ duyệt trước khi mua"
                          : action === "DON_HET_HAN"
                            ? "Đơn cũ đã hết hạn, cần đơn mới từ bác sĩ"
                            : "Cần đơn bác sĩ đã duyệt để mua"}
                    </p>
                  </div>
                  <BuyButton med={c.med} />
                </Card>
              );
            })}
          </div>
          <div className="mt-6">
            <Notice tone="peach" title="Đừng chờ đến viên cuối">
              Một số thuốc không nên ngừng đột ngột. Nếu chưa kịp có đơn mới, hãy gọi bác sĩ kê đơn.
            </Notice>
          </div>
        </section>
        <div className="grid gap-6">
          <Card>
            <h2 className="text-xl font-semibold">Lịch tái khám</h2>
            <ul className="mt-2 divide-y divide-brand-line">
              {appointments.map((a) => {
                const left = daysFromToday(a.date);
                return (
                  <li key={a.id} className="py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-lg font-bold text-brand-teal">{dmy(a.date)}</p>
                        <p className="font-semibold">{a.place}</p>
                        <p className="text-brand-muted">
                          {a.reason}. {left > 0 ? `Còn ${left} ngày.` : left === 0 ? "Hôm nay." : "Đã qua."}
                        </p>
                      </div>
                      <button
                        aria-label={`Xóa lịch khám ngày ${dmy(a.date)}`}
                        className="grid size-10 place-items-center rounded-field text-brand-muted hover:bg-brand-mist"
                        onClick={() =>
                          patch((s) => ({ appointments: s.appointments.filter((x) => x.id !== a.id) }))
                        }
                      >
                        <Trash2 aria-hidden className="size-5" />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <Toggle
                        checked={a.remind}
                        label={`Nhắc trước 3 ngày cho lịch ${dmy(a.date)}`}
                        onChange={(v) =>
                          patch((s) => ({
                            appointments: s.appointments.map((x) =>
                              x.id === a.id ? { ...x, remind: v } : x,
                            ),
                          }))
                        }
                      />{" "}
                      Nhắc trước 3 ngày
                    </div>
                  </li>
                );
              })}
              {!appointments.length && <li className="py-4 text-brand-muted">Chưa có lịch nào.</li>}
            </ul>
          </Card>
          <Card id="tai-kham">
            <form onSubmit={add} className="grid gap-4">
              <h2 className="text-xl font-semibold">Thêm lịch tái khám</h2>
              <Field label="Nơi khám">
                <input
                  required
                  pattern=".*\S.*"
                  className="field"
                  value={form.place}
                  onChange={(e) => setForm({ ...form, place: e.target.value })}
                />
              </Field>
              <Field label="Lý do">
                <input
                  required
                  pattern=".*\S.*"
                  className="field"
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                />
              </Field>
              <Field label="Ngày khám">
                <input
                  required
                  type="date"
                  min={DEMO_TODAY}
                  className="field"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </Field>
              <button className="btn btn-primary">
                <CalendarPlus aria-hidden className="size-5" /> Thêm lịch
              </button>
            </form>
          </Card>
        </div>
      </div>
    </>
  );
}
