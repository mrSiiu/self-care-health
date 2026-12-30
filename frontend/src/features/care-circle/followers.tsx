"use client";

import { images } from "@/assets/images";
import { UserPlus, X } from "@/components/ui/icons";
import { useState } from "react";
import { SafeImage } from "@/components/media/safe-image";
import { UserAvatar } from "@/features/profile/user-avatar";
import { Badge, Card, Field, Notice, PageHeader, Toggle } from "@/components/ui";
import { DEMO_TODAY, PROFILE, getMedicine } from "@/mocks";
import { newId } from "@/lib/id";
import { useStore } from "@/store";
import type { Follower, SideEffectReport } from "@/types";
import { dmy } from "@/lib/utils";

const SHARES: [keyof Follower["shares"], string][] = [
  ["schedule", "Lịch uống thuốc mỗi ngày"],
  ["prescriptions", "Đơn thuốc"],
  ["sideEffects", "Phản ánh khi dùng thuốc"],
];
const MAX = 3;

export function Followers() {
  const { followers, cabinet, reports, patch, notify } = useStore();
  const using = [...new Set(cabinet.filter((c) => c.status === "in_use").map((c) => c.slug))];
  const [invite, setInvite] = useState({ name: "", relation: "" });
  const [form, setForm] = useState({
    slug: "",
    symptom: "",
    level: "mild" as SideEffectReport["level"],
    since: DEMO_TODAY,
  });
  const family = followers.filter((f) => f.kind === "family").length;
  const mine = reports.filter((r) => r.patient === PROFILE.name);

  return (
    <>
      <PageHeader
        title="Người thân và bác sĩ"
        desc="Bạn chọn ai được xem và xem phần nào. Có thể tắt bất cứ lúc nào."
      />
      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="grid gap-6">
          {followers.map((f) => (
            <Card key={f.id}>
              <div className="flex flex-wrap items-center gap-4">
                {f.kind === "doctor" ? (
                  <SafeImage
                    src={images.doctor_avatar}
                    alt={`Chân dung ${f.name}`}
                    round
                    className="size-16"
                    sizes="64px"
                  />
                ) : (
                  <span
                    aria-hidden
                    className="grid size-16 shrink-0 place-items-center rounded-full bg-pe-amber-soft text-xl font-bold text-pe-amber"
                  >
                    {f.name.trim().split(/\s+/).pop()![0].toUpperCase()}
                  </span>
                )}
                <div className="min-w-0 flex-1 basis-40">
                  <h2 className="text-lg font-semibold">{f.name}</h2>
                  <p className="text-pe-muted">{f.relation}</p>
                </div>
                <button
                  className="btn btn-quiet"
                  onClick={() => {
                    patch((s) => ({ followers: s.followers.filter((x) => x.id !== f.id) }));
                    notify(`${f.name} không còn xem được dữ liệu của bạn`);
                  }}
                >
                  <X aria-hidden className="size-5" /> Ngừng chia sẻ
                </button>
              </div>
              <ul className="mt-4 divide-y divide-pe-border border-t border-pe-border">
                {SHARES.map(([k, label]) => (
                  <li key={k} className="flex items-center justify-between gap-4 py-3">
                    {label}
                    <Toggle
                      checked={f.shares[k]}
                      label={`Cho ${f.name} xem ${label.toLowerCase()}`}
                      onChange={(v) =>
                        patch((s) => ({
                          followers: s.followers.map((x) =>
                            x.id === f.id ? { ...x, shares: { ...x.shares, [k]: v } } : x,
                          ),
                        }))
                      }
                    />
                  </li>
                ))}
              </ul>
            </Card>
          ))}
          <Card>
            <h2 className="text-xl font-semibold">Thêm người thân</h2>
            {family >= MAX ? (
              <p className="mt-2 text-pe-muted">
                Bạn đã có đủ {MAX} người thân. Ngừng chia sẻ với một người để thêm người khác.
              </p>
            ) : (
              <form
                className="mt-4 grid gap-4 sm:grid-cols-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  patch((s) => ({
                    followers: [
                      ...s.followers,
                      {
                        id: newId("f"),
                        name: invite.name.trim(),
                        relation: invite.relation.trim(),
                        kind: "family",
                        shares: { schedule: false, prescriptions: false, sideEffects: false },
                      },
                    ],
                  }));
                  notify("Đã thêm. Bật các mục bạn muốn chia sẻ");
                  setInvite({ name: "", relation: "" });
                }}
              >
                <Field label="Họ tên">
                  <input
                    required
                    pattern=".*\S.*"
                    className="field"
                    value={invite.name}
                    onChange={(e) => setInvite({ ...invite, name: e.target.value })}
                  />
                </Field>
                <Field label="Quan hệ">
                  <input
                    required
                    pattern=".*\S.*"
                    className="field"
                    value={invite.relation}
                    onChange={(e) => setInvite({ ...invite, relation: e.target.value })}
                  />
                </Field>
                <button className="btn btn-outline justify-self-start">
                  <UserPlus aria-hidden className="size-5" /> Thêm người thân
                </button>
              </form>
            )}
          </Card>
        </div>

        <div className="grid gap-6">
          <Card>
            <div className="flex items-center gap-4">
              <UserAvatar alt="Ảnh đại diện của bạn" className="size-14" />
              <div>
                <p className="font-semibold">{PROFILE.name}</p>
                <p className="text-pe-muted">Đang chia sẻ với {followers.length} người</p>
              </div>
            </div>
          </Card>
          <Card>
            <form
              className="grid gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                const symptom = form.symptom.trim();
                if (!symptom) return notify("Hãy ghi bạn thấy gì sau khi uống thuốc");
                patch((s) => ({
                  reports: [
                    {
                      id: `PA-${Math.max(...s.reports.map((r) => Number(r.id.slice(3)))) + 1}`,
                      patient: PROFILE.name,
                      ...form,
                      symptom,
                      status: "new",
                    },
                    ...s.reports,
                  ],
                }));
                notify("Đã gửi phản ánh cho bác sĩ");
                setForm({ slug: "", symptom: "", level: "mild", since: DEMO_TODAY });
              }}
            >
              <h2 className="text-xl font-semibold">Thấy lạ sau khi uống thuốc?</h2>
              <Field label="Thuốc đang dùng">
                <select
                  required
                  className="field"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                >
                  <option value="">Chọn thuốc</option>
                  {using.map((s) => (
                    <option key={s} value={s}>
                      {getMedicine(s)?.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Bạn thấy gì">
                <textarea
                  required
                  rows={3}
                  className="field"
                  value={form.symptom}
                  onChange={(e) => setForm({ ...form, symptom: e.target.value })}
                />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Mức độ">
                  <select
                    className="field"
                    value={form.level}
                    onChange={(e) => setForm({ ...form, level: e.target.value as SideEffectReport["level"] })}
                  >
                    <option value="mild">Nhẹ</option>
                    <option value="moderate">Vừa</option>
                    <option value="severe">Nặng</option>
                  </select>
                </Field>
                <Field label="Từ ngày">
                  <input
                    required
                    type="date"
                    max={DEMO_TODAY}
                    className="field"
                    value={form.since}
                    onChange={(e) => setForm({ ...form, since: e.target.value })}
                  />
                </Field>
              </div>
              {form.level === "severe" && (
                <Notice tone="danger" title="Gọi 115 hoặc đến cơ sở y tế gần nhất">
                  Khó thở, sưng mặt, phát ban toàn thân hoặc ngất cần xử lý ngay, không chờ bác sĩ trả lời ở
                  đây.
                </Notice>
              )}
              <button className="btn btn-primary">Gửi phản ánh cho bác sĩ</button>
            </form>
          </Card>
          {mine.map((r) => (
            <Card key={r.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{getMedicine(r.slug)?.name}</p>
                {r.status === "new" ? (
                  <Badge tone="amber">Chờ bác sĩ</Badge>
                ) : (
                  <Badge tone="teal">Đã trả lời</Badge>
                )}
              </div>
              <p className="mt-1">{r.symptom}</p>
              <p className="text-pe-muted">Từ {dmy(r.since)}</p>
              {r.reply && (
                <div className="mt-3">
                  <Notice title="Bác sĩ trả lời">{r.reply}</Notice>
                </div>
              )}
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
