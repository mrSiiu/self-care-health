"use client";

import { useState } from "react";
import { images } from "@/assets/images";
import { SafeImage } from "@/components/media/safe-image";
import { Badge, Card, Empty, Notice, PageHeader } from "@/components/ui";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldCheck,
} from "@/components/ui/icons";
import { cx, dmy } from "@/lib/utils";
import { PROFILE, getMedicine } from "@/mocks";
import { useStore } from "@/store";
import type { SideEffectReport } from "@/types";

type StatusTab = "new" | "replied" | "all";
type SeverityFilter = "all" | SideEffectReport["level"];

const LEVEL = {
  mild: ["Nhẹ", "gray"],
  moderate: ["Vừa", "amber"],
  severe: ["Nặng", "danger"],
} as const;
const RANK = { severe: 0, moderate: 1, mild: 2 };

function ReportCard({ r }: { r: SideEffectReport }) {
  const { patch, notify, prescriptions } = useStore();
  const [text, setText] = useState("");
  const med = getMedicine(r.slug);
  const matchingRx = prescriptions.find(
    (p) => p.patient === r.patient && p.lines.some((l) => l.slug === r.slug),
  );
  const line = matchingRx?.lines.find((l) => l.slug === r.slug);
  const isSevereOpen = r.level === "severe" && r.status === "new";

  return (
    <Card className={cx(isSevereOpen && "border-2! border-pe-danger!")}>
      {isSevereOpen && (
        <div className="mb-4 flex items-center gap-2 rounded-field border border-pe-danger/20 bg-pe-danger-soft px-3.5 py-2 text-xs font-bold text-pe-danger">
          <AlertTriangle aria-hidden className="size-4 shrink-0" />
          <span>Cảnh báo mức nặng — ưu tiên đánh giá sớm</span>
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl leading-[1.35] font-bold text-pe-ink">{r.patient}</h2>
          <p className="mt-1 text-sm text-pe-muted tabular-nums">
            {r.id} · {med?.name ?? "Thuốc ngoài danh mục"} · Từ {dmy(r.since)}
          </p>
        </div>
        <Badge tone={LEVEL[r.level][1]}>Mức độ: {LEVEL[r.level][0]}</Badge>
      </div>

      <p className="mt-4 max-w-[70ch] text-base leading-[1.6] font-normal text-pe-ink">
        {r.symptom}
      </p>

      {(line || (matchingRx?.allergies.length ?? 0) > 0) && (
        <div className="safety-callout">
          <p className="text-sm font-bold text-pe-callout-ink">Ngữ cảnh đơn thuốc &amp; dị ứng</p>
          <div className="mt-1.5 space-y-1 text-base leading-[1.6] text-pe-callout-ink">
            {line && <p className="max-w-[70ch]">Đơn đang ghi: {line.usage}.</p>}
            {matchingRx && matchingRx.allergies.length > 0 && (
              <p className="max-w-[70ch]">Dị ứng ghi nhận: {matchingRx.allergies.join(", ")}.</p>
            )}
          </div>
        </div>
      )}

      {r.reply ? (
        <div className="mt-4">
          <Notice title="Bạn đã trả lời">
            <span className="max-w-[70ch] text-base leading-[1.6]">{r.reply}</span>
          </Notice>
        </div>
      ) : (
        <form
          className="mt-4 border-t border-pe-border pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            patch((s) => ({
              reports: s.reports.map((x) =>
                x.id === r.id ? { ...x, status: "replied", reply: text.trim() } : x,
              ),
            }));
            notify("Đã gửi trả lời");
          }}
        >
          <label>
            <span className="mb-1.5 block text-sm font-semibold text-pe-ink">
              Trả lời người bệnh
            </span>
            <textarea
              rows={3}
              className="field min-h-12"
              placeholder="Ghi hướng dẫn theo dõi hoặc hẹn tái khám..."
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="submit" className="btn btn-primary min-h-12" disabled={!text.trim()}>
              Gửi trả lời
            </button>
          </div>
        </form>
      )}
    </Card>
  );
}

export function DoctorReports() {
  const { account, reports: all, followers } = useStore();
  // Hide a patient's reports from the doctor view once sharing is turned off
  const shared = followers.some(
    (f) => f.kind === "doctor" && f.name === account?.name && f.shares.sideEffects,
  );
  const reports = all.filter((r) => shared || r.patient !== PROFILE.name);
  const [tab, setTab] = useState<StatusTab>("new");
  const [severity, setSeverity] = useState<SeverityFilter>("all");

  const newCount = reports.filter((r) => r.status === "new").length;
  const repliedCount = reports.filter((r) => r.status === "replied").length;
  const severeCount = reports.filter((r) => r.level === "severe" && r.status === "new").length;

  const list = reports
    .filter((r) => (tab === "all" ? true : r.status === tab))
    .filter((r) => (severity === "all" ? true : r.level === severity))
    .sort((a, b) => RANK[a.level] - RANK[b.level]);

  return (
    <>
      <PageHeader
        title="Phản ánh khi dùng thuốc"
        desc="Chỉ hiện người bệnh đã đồng ý chia sẻ. Phản ánh mức nặng được ưu tiên xếp lên đầu."
      >
        <div className="flex items-center gap-3 rounded-full border border-pe-border bg-white px-3.5 py-2 shadow-card">
          <SafeImage src={images.doctor_avatar} alt="" round className="size-11 shrink-0" sizes="44px" />
          <div className="min-w-0 pr-1">
            <p className="truncate text-sm font-bold text-pe-ink">{account?.name ?? "Bác sĩ phụ trách"}</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-pe-muted">
              <span className="tabular-nums">{account?.license ?? "Chưa cập nhật CCHN"}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-pe-success-soft px-2 py-0.5 font-semibold text-pe-success">
                <ShieldCheck aria-hidden className="size-3" /> Chia sẻ có đồng ý
              </span>
            </div>
          </div>
        </div>
      </PageHeader>

      {/* Clinical Triage KPI Strip */}
      <div className="mb-6 grid gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="flex items-center gap-3.5 rounded-card border border-pe-border bg-white p-4 shadow-card">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-pe-danger-soft text-pe-danger">
            <AlertTriangle aria-hidden className="size-5" />
          </span>
          <div>
            <p className="text-xs font-medium text-pe-muted">Mức nặng cần ưu tiên</p>
            <p className="text-2xl font-bold text-pe-danger tabular-nums">{severeCount}</p>
          </div>
        </div>
        <div className="flex items-center gap-3.5 rounded-card border border-pe-border bg-white p-4 shadow-card">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-pe-amber-soft text-pe-amber">
            <Clock aria-hidden className="size-5" />
          </span>
          <div>
            <p className="text-xs font-medium text-pe-muted">Chờ trả lời</p>
            <p className="text-2xl font-bold text-pe-ink tabular-nums">{newCount}</p>
          </div>
        </div>
        <div className="flex items-center gap-3.5 rounded-card border border-pe-border bg-white p-4 shadow-card">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-pe-success-soft text-pe-success">
            <CheckCircle2 aria-hidden className="size-5" />
          </span>
          <div>
            <p className="text-xs font-medium text-pe-muted">Đã trả lời</p>
            <p className="text-2xl font-bold text-pe-ink tabular-nums">{repliedCount}</p>
          </div>
        </div>
      </div>

      {/* Unified Filter Tab Bar + Severity Filter Pills */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-card border border-pe-border bg-white p-2 shadow-card">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Lọc trạng thái phản ánh">
          {(
            [
              ["new", "Chờ trả lời", newCount],
              ["replied", "Đã trả lời", repliedCount],
              ["all", "Tất cả", reports.length],
            ] as const
          ).map(([id, label, count]) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(id)}
                className={cx(
                  "inline-flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                  active
                    ? "bg-pe-teal text-white"
                    : "text-pe-muted hover:bg-pe-surface hover:text-pe-ink",
                )}
              >
                <span>{label}</span>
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

        <div className="flex flex-wrap gap-1.5 px-1" role="group" aria-label="Lọc theo mức độ">
          {(
            [
              ["all", "Tất cả mức độ"],
              ["severe", "Nặng"],
              ["moderate", "Vừa"],
              ["mild", "Nhẹ"],
            ] as const
          ).map(([id, label]) => {
            const active = severity === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSeverity(id)}
                className={cx(
                  "inline-flex min-h-9 items-center rounded-full px-3 text-xs font-semibold transition-colors",
                  active
                    ? id === "severe"
                      ? "bg-pe-danger text-white"
                      : id === "moderate"
                        ? "bg-pe-amber text-white"
                        : "bg-pe-teal-dark text-white"
                    : "bg-pe-surface text-pe-body hover:bg-pe-teal-soft hover:text-pe-teal",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {!list.length && (
        <Empty title="Không có phản ánh nào ở bộ lọc này">
          <p>Hãy chuyển trạng thái hoặc mức độ để xem thêm phản ánh.</p>
        </Empty>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {list.map((r) => (
          <ReportCard key={r.id} r={r} />
        ))}
      </div>
    </>
  );
}
