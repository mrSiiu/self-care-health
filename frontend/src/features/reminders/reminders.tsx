"use client";

import { images } from "@/assets/images";
import { Check, Plus, Trash2, Undo2 } from "lucide-react";
import { useState } from "react";
import { Badge, Banner, Card, Empty, Field, Notice, Toggle } from "@/components/ui";
import { CITIES, getMedicine } from "@/mocks";
import { newId } from "@/lib/id";
import { useStore } from "@/store";
import type { Reminder } from "@/types";
import { useNow } from "@/lib/use-now";
import { convertTime, cx, dayShiftLabel } from "@/lib/utils";

const VN = "Asia/Ho_Chi_Minh";

export function Reminders() {
  const { reminders, cabinet, timezone, patch, notify } = useStore();
  const now = useNow();
  const [form, setForm] = useState({ slug: "", time: "08:00", usage: "" });
  const list = [...reminders].sort((a, b) => a.time.localeCompare(b.time));
  const update = (id: string, p: Partial<Reminder>) =>
    patch((s) => ({ reminders: s.reminders.map((r) => (r.id === id ? { ...r, ...p } : r)) }));
  const slugs = [...new Set(cabinet.map((c) => c.slug))];
  const done = list.filter((r) => r.on && r.today === "da-uong").length;
  const on = list.filter((r) => r.on).length;

  function add(e: React.FormEvent) {
    e.preventDefault();
    patch((s) => ({
      reminders: [
        ...s.reminders,
        {
          id: newId("n"),
          slug: form.slug,
          time: form.time,
          usage: form.usage.trim(),
          on: true,
          today: "cho",
        },
      ],
    }));
    notify("Đã thêm giờ nhắc");
    setForm({ slug: "", time: "08:00", usage: "" });
  }

  return (
    <>
      <Banner
        title="Lịch nhắc uống thuốc"
        desc={`Hôm nay đã uống ${done} trong ${on} lần. Giờ nhắc tính theo nơi bạn đang ở.`}
        image={images.step_reminder}
        alt="Điện thoại hiện nhắc giờ uống thuốc buổi sáng"
      />
      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <h2 className="text-xl font-semibold">Hôm nay</h2>
          {!list.length && (
            <div className="mt-4">
              <Empty title="Chưa có giờ nhắc">
                <p>Thêm giờ nhắc cho thuốc trong tủ của bạn.</p>
              </Empty>
            </div>
          )}
          <ul className="mt-2 divide-y divide-brand-line">
            {list.map((r) => {
              const name = getMedicine(r.slug)?.name ?? "Thuốc";
              const vn = now && timezone !== VN ? convertTime(r.time, timezone, VN, now) : null;
              return (
                <li key={r.id} className={cx("py-5", !r.on && "text-brand-muted")}>
                  <div className="flex flex-wrap items-start gap-x-4 gap-y-2 sm:flex-nowrap">
                    <div className="w-24 shrink-0">
                      <p
                        className={cx("text-3xl leading-9 font-bold tabular-nums", r.on && "text-brand-teal")}
                      >
                        {r.time}
                      </p>
                      {vn && (
                        <p className="text-sm text-brand-muted">
                          Việt Nam {vn.time}
                          {vn.dayShift !== 0 && `, ${dayShiftLabel(vn.dayShift)}`}
                        </p>
                      )}
                    </div>
                    <div className="order-last min-w-0 basis-full sm:order-none sm:flex-1 sm:basis-0">
                      <p className="text-lg font-semibold">{name}</p>
                      <p>{r.usage}</p>
                      {r.on && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {r.today === "cho" ? (
                            <>
                              <button
                                className="btn btn-teal"
                                onClick={() => update(r.id, { today: "da-uong" })}
                              >
                                <Check aria-hidden className="size-5" /> Đã uống
                              </button>
                              <button
                                className="btn btn-quiet"
                                onClick={() => update(r.id, { today: "bo-qua" })}
                              >
                                Bỏ qua lần này
                              </button>
                            </>
                          ) : (
                            <>
                              <Badge
                                tone={r.today === "da-uong" ? "teal" : "gray"}
                                icon={r.today === "da-uong" ? Check : undefined}
                              >
                                {r.today === "da-uong" ? "Đã uống" : "Đã bỏ qua"}
                              </Badge>
                              <button
                                className="btn btn-quiet"
                                onClick={() => update(r.id, { today: "cho" })}
                              >
                                <Undo2 aria-hidden className="size-5" /> Hoàn tác
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="ml-auto flex items-center gap-2">
                      <Toggle
                        checked={r.on}
                        onChange={(v) => update(r.id, { on: v })}
                        label={`Nhắc ${name} lúc ${r.time}`}
                      />
                      <button
                        aria-label={`Xóa giờ nhắc ${name} lúc ${r.time}`}
                        className="grid size-10 place-items-center rounded-field text-brand-muted hover:bg-brand-mist"
                        onClick={() =>
                          patch((s) => ({ reminders: s.reminders.filter((x) => x.id !== r.id) }))
                        }
                      >
                        <Trash2 aria-hidden className="size-5" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <Notice tone="peach" title="Lỡ quên một lần?">
            Không tự uống gấp đôi để bù. Xem hướng dẫn trên đơn hoặc hỏi dược sĩ.
          </Notice>
        </Card>

        <div className="grid gap-6">
          <Card>
            <h2 className="text-xl font-semibold">Bạn đang ở đâu?</h2>
            <Field label="Múi giờ nhắc" className="mt-4">
              <select
                className="field"
                value={timezone}
                onChange={(e) => patch(() => ({ timezone: e.target.value }))}
              >
                {CITIES.map((c) => (
                  <option key={c.tz} value={c.tz}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Field>
            <p className="mt-3 text-brand-muted">
              Đổi nơi ở không tự dời giờ uống. Hỏi bác sĩ hoặc dược sĩ trước khi chuyển lịch sang múi giờ mới.
            </p>
          </Card>
          <Card>
            <form onSubmit={add} className="grid gap-4">
              <h2 className="text-xl font-semibold">Thêm giờ nhắc</h2>
              <Field label="Thuốc trong tủ">
                <select
                  required
                  className="field"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                >
                  <option value="">Chọn thuốc</option>
                  {slugs.map((s) => (
                    <option key={s} value={s}>
                      {getMedicine(s)?.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Giờ uống">
                <input
                  required
                  type="time"
                  className="field"
                  value={form.time}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                />
              </Field>
              <Field label="Cách dùng" hint="Chép đúng như trên đơn hoặc nhãn thuốc.">
                <input
                  required
                  pattern=".*\S.*"
                  className="field"
                  value={form.usage}
                  onChange={(e) => setForm({ ...form, usage: e.target.value })}
                />
              </Field>
              <button className="btn btn-primary">
                <Plus aria-hidden className="size-5" /> Thêm giờ nhắc
              </button>
            </form>
          </Card>
        </div>
      </div>
    </>
  );
}
