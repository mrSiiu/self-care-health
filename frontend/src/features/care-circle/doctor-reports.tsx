"use client";

import { images } from "@/assets/images";
import { useState } from "react";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, Card, Empty, Notice, PageHeader } from "@/components/ui";
import { PROFILE, getMedicine } from "@/mocks";
import { useStore } from "@/store";
import type { SideEffectReport } from "@/types";
import { cx, dmy } from "@/lib/utils";

const LEVEL = { nhe: ["Nhẹ", "gray"], vua: ["Vừa", "peach"], nang: ["Nặng", "coral"] } as const;
const RANK = { nang: 0, vua: 1, nhe: 2 };

function ReportCard({ r }: { r: SideEffectReport }) {
  const { patch, notify, prescriptions } = useStore();
  const [text, setText] = useState("");
  const med = getMedicine(r.slug);
  const line = prescriptions
    .filter((p) => p.patient === r.patient)
    .flatMap((p) => p.lines)
    .find((l) => l.slug === r.slug);
  return (
    <Card className={cx(r.level === "nang" && r.status === "moi" && "!border-2 !border-brand-coral")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">{r.patient}</h2>
          <p className="text-brand-muted">
            {r.id}, {med?.name}, từ {dmy(r.since)}
          </p>
        </div>
        <Badge tone={LEVEL[r.level][1]}>Mức độ: {LEVEL[r.level][0]}</Badge>
      </div>
      <p className="mt-4 text-lg leading-7">{r.symptom}</p>
      {line && <p className="mt-2 text-brand-muted">Đơn đang ghi: {line.usage}.</p>}
      {r.reply ? (
        <div className="mt-4">
          <Notice title="Bạn đã trả lời">{r.reply}</Notice>
        </div>
      ) : (
        <form
          className="mt-4"
          onSubmit={(e) => {
            e.preventDefault();
            patch((s) => ({
              reports: s.reports.map((x) =>
                x.id === r.id ? { ...x, status: "da-tra-loi", reply: text.trim() } : x,
              ),
            }));
            notify("Đã gửi trả lời");
          }}
        >
          <label>
            <span className="mb-1.5 block font-medium">Trả lời người bệnh</span>
            <textarea rows={3} className="field" value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <button className="btn btn-teal mt-3" disabled={!text.trim()}>
            Gửi trả lời
          </button>
        </form>
      )}
    </Card>
  );
}

export function DoctorReports() {
  const { account, reports: all, followers } = useStore();
  // Người dùng tắt chia sẻ thì phản ánh của họ biến mất khỏi trang bác sĩ
  const shared = followers.some((f) => f.kind === "bac-si" && f.name === account?.name && f.shares.phanAnh);
  const reports = all.filter((r) => shared || r.patient !== PROFILE.name);
  const [tab, setTab] = useState<SideEffectReport["status"]>("moi");
  const list = reports.filter((r) => r.status === tab).sort((a, b) => RANK[a.level] - RANK[b.level]);
  return (
    <>
      <PageHeader
        title="Phản ánh khi dùng thuốc"
        desc="Chỉ hiện người bệnh đã đồng ý chia sẻ. Mức nặng được xếp lên đầu."
      >
        <div className="flex items-center gap-3">
          <SafeImage src={images.doctor_avatar} alt="" round className="size-14" sizes="56px" />
          <div>
            <p className="font-semibold">{account?.name}</p>
            <p className="text-brand-muted">{account?.license}</p>
          </div>
        </div>
      </PageHeader>
      <div className="mb-6 flex gap-2" role="group" aria-label="Lọc phản ánh">
        {(
          [
            ["moi", "Chờ trả lời"],
            ["da-tra-loi", "Đã trả lời"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
            className={cx("btn px-4", tab === id ? "btn-teal" : "btn-outline")}
          >
            {label} ({reports.filter((r) => r.status === id).length})
          </button>
        ))}
      </div>
      {!list.length && <Empty title="Không có phản ánh nào ở mục này" />}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {list.map((r) => (
          <ReportCard key={r.id} r={r} />
        ))}
      </div>
    </>
  );
}
