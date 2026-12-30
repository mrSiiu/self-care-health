"use client";

import { useMemo, useState } from "react";
import { Badge, Card, Empty, Notice, RxBadge, RxStatusBadge } from "@/components/ui";
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Info,
  Pill,
  Plus,
  Search,
  Trash2,
} from "@/components/ui/icons";
import { allergyHits, cx, dmy, duplicateIngredients } from "@/lib/utils";
import { DEMO_TODAY, PROFILE, getMedicine } from "@/mocks";
import { useStore } from "@/store";
import type { Medicine, Prescription } from "@/types";

type ExamStatus = "waiting" | "in_progress" | "completed" | "cancelled";
type ChannelFilter = "all" | "clinic" | "online";

const EXAM_STATUS_BADGE: Record<ExamStatus, { label: string; tone: "amber" | "teal" | "gray" | "danger" }> = {
  waiting: { label: "Chờ khám", tone: "amber" },
  in_progress: { label: "Đang khám", tone: "teal" },
  completed: { label: "Đã kết thúc", tone: "gray" },
  cancelled: { label: "Đã hủy", tone: "danger" },
};

function inferChannel(place: string): "clinic" | "online" {
  const lower = place.toLowerCase();
  return lower.includes("trực tuyến") || lower.includes("online") || lower.includes("video")
    ? "online"
    : "clinic";
}

/** 1. Hàng đợi khám và tư vấn trực tuyến (Dữ liệu minh họa) */
export function DemoExamQueueTab({
  examStatuses,
  onStatusChange,
  onOpenRecords,
  onOpenPrescribe,
}: {
  examStatuses: Record<string, ExamStatus>;
  onStatusChange: (id: string, status: ExamStatus) => void;
  onOpenRecords: () => void;
  onOpenPrescribe: () => void;
}) {
  const { appointments, notify } = useStore();
  const [channel, setChannel] = useState<ChannelFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(appointments[0]?.id ?? null);

  const sorted = useMemo(
    () =>
      [...appointments]
        .sort((a, b) => a.date.localeCompare(b.date))
        .filter((a) => (channel === "all" ? true : inferChannel(a.place) === channel)),
    [appointments, channel],
  );

  const active = sorted.find((a) => a.id === selectedId) ?? sorted[0] ?? null;
  const activeStatus: ExamStatus = active ? (examStatuses[active.id] ?? "waiting") : "waiting";

  return (
    <div className="pharmacist-split">
      {/* Left 38%: Channel filter + appointment queue */}
      <div className="space-y-2.5 rounded-card border border-staff-border bg-staff-surface p-3">
        <div className="flex items-center justify-between gap-2 border-b border-staff-border pb-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-pe-ink">Hàng đợi khám</h2>
            <span className="rounded-full bg-pe-amber-soft px-2 py-0.5 text-xs font-bold text-pe-amber tabular-nums">
              {sorted.length}
            </span>
          </div>
          <Badge tone="amber">Dữ liệu minh họa</Badge>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lọc kênh khám">
          {(
            [
              ["all", "Tất cả"],
              ["clinic", "Tại phòng khám"],
              ["online", "Trực tuyến"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setChannel(id)}
              className={cx(
                "inline-flex min-h-8 items-center rounded-full px-2.5 text-xs font-semibold transition-colors",
                channel === id
                  ? "bg-pe-teal text-white"
                  : "bg-staff-canvas text-pe-body hover:bg-pe-teal-soft hover:text-pe-teal",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {!sorted.length ? (
          <p className="py-6 text-center text-xs text-pe-muted">
            Chưa có lượt hẹn nào ở kênh này.
          </p>
        ) : (
          <div className="space-y-2">
            {sorted.map((item) => {
              const status = examStatuses[item.id] ?? "waiting";
              const isCur = item.id === active?.id;
              const isOnline = inferChannel(item.place) === "online";
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  aria-pressed={isCur}
                  className={cx(
                    "w-full rounded-field border px-3 py-2.5 text-left transition-colors",
                    isCur
                      ? "border-2! border-pe-teal! bg-pe-teal-soft/35"
                      : "border-staff-border bg-staff-surface hover:border-pe-teal/55",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="truncate text-[13px] font-bold text-pe-ink">
                      {PROFILE.name}
                    </strong>
                    <Badge tone={EXAM_STATUS_BADGE[status].tone}>
                      {EXAM_STATUS_BADGE[status].label}
                    </Badge>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-pe-body">{item.reason}</p>
                  <p className="mt-1 flex items-center justify-between gap-2 text-xs text-pe-muted tabular-nums">
                    <span>{isOnline ? "Trực tuyến" : "Tại phòng khám"}</span>
                    <span>{dmy(item.date)}</span>
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right 62%: Selected visit detail & workflow actions */}
      <div className="min-w-0">
        {!active ? (
          <Empty title="Chưa chọn lượt khám">
            <p>Chọn một lượt hẹn bên trái để xem lý do khám và tiếp nhận.</p>
          </Empty>
        ) : (
          <Card className="border-staff-border p-4 shadow-none">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-staff-border pb-3">
              <div>
                <p className="text-xs font-semibold tracking-wide text-pe-muted uppercase">
                  Lượt khám · <span className="tabular-nums">{active.id}</span> · Dữ liệu minh họa
                </p>
                <h2 className="mt-0.5 text-xl font-bold text-pe-ink">{PROFILE.name}</h2>
                <p className="mt-0.5 text-xs text-pe-muted tabular-nums">
                  {active.place} · Ngày hẹn {dmy(active.date)}
                </p>
              </div>
              <Badge tone={EXAM_STATUS_BADGE[activeStatus].tone}>
                {EXAM_STATUS_BADGE[activeStatus].label}
              </Badge>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <p className="mb-1 text-xs font-semibold tracking-wide text-pe-muted uppercase">
                  Lý do khám / tái khám
                </p>
                <p className="max-w-[70ch] text-base leading-[1.6] text-pe-ink">{active.reason}</p>
              </div>

              <div className="rounded-field border border-staff-border bg-staff-canvas/60 p-3 text-xs text-pe-body">
                <p className="font-semibold text-pe-ink">Thông tin nhanh</p>
                <p className="mt-1">
                  Nhóm máu: <strong>{PROFILE.blood}</strong> · Dị ứng:{" "}
                  <strong>{PROFILE.allergies.length ? PROFILE.allergies.join(", ") : "Chưa ghi nhận"}</strong>
                </p>
                <p className="mt-0.5">
                  Kênh: <strong>{inferChannel(active.place) === "online" ? "Tư vấn trực tuyến" : "Tại phòng khám"}</strong>
                </p>
              </div>

              <div className="flex flex-wrap gap-2 border-t border-staff-border pt-4">
                {activeStatus === "waiting" && (
                  <button
                    type="button"
                    onClick={() => {
                      onStatusChange(active.id, "in_progress");
                      notify("Đã tiếp nhận lượt khám (dữ liệu minh họa).");
                    }}
                    className="btn btn-primary min-h-10 px-4 py-2 text-sm"
                  >
                    <Check aria-hidden className="size-4" />{" "}
                    {inferChannel(active.place) === "online" ? "Mở phiên tư vấn" : "Tiếp nhận khám"}
                  </button>
                )}
                {activeStatus === "in_progress" && (
                  <button
                    type="button"
                    onClick={() => {
                      onStatusChange(active.id, "completed");
                      notify("Đã kết thúc lượt khám (dữ liệu minh họa).");
                    }}
                    className="btn btn-approve min-h-10 px-4 py-2 text-sm"
                  >
                    <CheckCircle2 aria-hidden className="size-4" /> Kết thúc khám
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenRecords}
                  className="btn btn-outline min-h-10 px-3.5 py-2 text-sm"
                >
                  <FileText aria-hidden className="size-4" /> Mở hồ sơ sức khỏe
                </button>
                <button
                  type="button"
                  onClick={onOpenPrescribe}
                  className="btn btn-outline min-h-10 px-3.5 py-2 text-sm"
                >
                  <Pill aria-hidden className="size-4" /> Kê đơn điện tử
                </button>
                {activeStatus === "waiting" && (
                  <button
                    type="button"
                    onClick={() => {
                      onStatusChange(active.id, "cancelled");
                      notify("Đã hủy lượt hẹn (dữ liệu minh họa).");
                    }}
                    className="btn btn-quiet min-h-10 px-3 py-2 text-sm text-pe-danger hover:bg-pe-danger-soft"
                  >
                    Hủy lượt hẹn
                  </button>
                )}
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

/** 2. Hồ sơ sức khỏe và tiền sử dị ứng (Dữ liệu minh họa) */
export function DemoHealthRecordTab({
  onOpenPrescribe,
}: {
  onOpenPrescribe: () => void;
}) {
  const { cabinet, prescriptions } = useStore();
  const [section, setSection] = useState<"history" | "rx" | "labs">("history");

  const activeMeds = cabinet.filter((c) => c.status === "in_use");
  const pastRx = prescriptions.filter((p) => p.mine);

  return (
    <div className="pharmacist-split">
      {/* Left 38%: Pinned summary of allergies, conditions, active medicines */}
      <div className="space-y-3">
        <Card className="border-staff-border p-4 shadow-none">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-staff-border pb-3">
            <div>
              <p className="text-xs font-semibold tracking-wide text-pe-muted uppercase">
                Tóm tắt hồ sơ · Dữ liệu minh họa
              </p>
              <h2 className="mt-0.5 text-xl font-bold text-pe-ink">{PROFILE.name}</h2>
              <p className="mt-0.5 text-xs text-pe-muted">{PROFILE.school}</p>
            </div>
            <Badge tone="gray">Nhóm máu {PROFILE.blood}</Badge>
          </div>

          <div className="mt-3 space-y-3 text-xs">
            <div>
              <p className="mb-1 font-semibold text-pe-ink">Dị ứng đã xác nhận</p>
              {PROFILE.allergies.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {PROFILE.allergies.map((a) => (
                    <Badge key={a} tone="danger">
                      {a}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-pe-muted">Chưa có dữ liệu dị ứng được xác nhận.</p>
              )}
            </div>

            <div>
              <p className="mb-1 font-semibold text-pe-ink">Bệnh nền ghi nhận</p>
              {PROFILE.conditions.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {PROFILE.conditions.map((c) => (
                    <Badge key={c} tone="amber">
                      {c}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-pe-muted">Chưa ghi nhận bệnh nền.</p>
              )}
            </div>

            <div>
              <p className="mb-1 font-semibold text-pe-ink">
                Thuốc đang dùng ({activeMeds.length})
              </p>
              {activeMeds.length ? (
                <ul className="space-y-1 text-pe-body">
                  {activeMeds.map((c) => {
                    const med = getMedicine(c.slug);
                    return (
                      <li key={c.id} className="flex items-center justify-between gap-2 tabular-nums">
                        <span className="truncate font-medium text-pe-ink">{med?.name ?? c.slug}</span>
                        <span className="shrink-0 text-pe-muted">Còn {c.left}</span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-pe-muted">Chưa có thuốc đang dùng trong tủ thuốc.</p>
              )}
            </div>
          </div>

          <div className="mt-4 border-t border-staff-border pt-3">
            <button
              type="button"
              onClick={onOpenPrescribe}
              className="btn btn-primary min-h-9 w-full py-1.5 text-xs"
            >
              <Pill aria-hidden className="size-3.5" /> Chuyển sang kê đơn điện tử
            </button>
          </div>
        </Card>
      </div>

      {/* Right 62%: Tiền sử / Đơn thuốc cũ / Kết quả xét nghiệm */}
      <div className="min-w-0 space-y-3">
        <div
          role="group"
          aria-label="Mục hồ sơ sức khỏe"
          className="flex flex-wrap gap-1.5 rounded-card border border-staff-border bg-staff-surface p-2"
        >
          {(
            [
              ["history", "Tiền sử"],
              ["rx", `Đơn thuốc cũ (${pastRx.length})`],
              ["labs", "Kết quả xét nghiệm"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={section === id}
              onClick={() => setSection(id)}
              className={cx(
                "inline-flex min-h-9 items-center rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                section === id
                  ? "bg-pe-teal text-white"
                  : "text-pe-muted hover:bg-staff-canvas hover:text-pe-ink",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {section === "history" && (
          <Card className="border-staff-border p-4 shadow-none">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-pe-ink">Tiền sử sức khỏe &amp; dị ứng</h3>
              <Badge tone="amber">Dữ liệu minh họa</Badge>
            </div>
            <div className="space-y-3 text-sm">
              <div className="rounded-field border border-staff-border bg-staff-canvas/60 p-3">
                <p className="text-xs font-semibold text-pe-muted uppercase">Ngày sinh / Cơ sở</p>
                <p className="mt-1 text-pe-ink tabular-nums">
                  {dmy(PROFILE.birth)} · {PROFILE.school}
                </p>
              </div>
              <div className="rounded-field border border-staff-border bg-pe-danger-soft/45 p-3">
                <p className="text-xs font-semibold text-pe-danger uppercase">Dị ứng thuốc / hoạt chất</p>
                <p className="mt-1 text-pe-ink">
                  {PROFILE.allergies.length ? PROFILE.allergies.join(", ") : "Chưa có dữ liệu."}
                </p>
                <p className="mt-1 text-xs text-pe-muted">
                  Nguồn: hồ sơ người bệnh tự khai (chế độ minh họa).
                </p>
              </div>
              <div className="rounded-field border border-staff-border bg-staff-canvas/60 p-3">
                <p className="text-xs font-semibold text-pe-muted uppercase">Bệnh nền</p>
                <p className="mt-1 text-pe-ink">
                  {PROFILE.conditions.length ? PROFILE.conditions.join(", ") : "Chưa có dữ liệu."}
                </p>
              </div>
            </div>
          </Card>
        )}

        {section === "rx" && (
          <Card className="border-staff-border p-4 shadow-none">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-pe-ink">Đơn thuốc cũ</h3>
              <Badge tone="amber">Dữ liệu minh họa</Badge>
            </div>
            {!pastRx.length ? (
              <Empty title="Chưa có đơn thuốc cũ" />
            ) : (
              <div className="overflow-x-auto rounded-field border border-staff-border">
                <table className="w-full min-w-[520px] border-collapse text-left text-[13px]">
                  <thead className="bg-staff-canvas">
                    <tr className="border-b border-staff-border text-xs font-semibold tracking-wide text-pe-muted uppercase">
                      <th scope="col" className="px-2.5 py-2">Mã đơn</th>
                      <th scope="col" className="px-2.5 py-2">Bác sĩ / Cơ sở</th>
                      <th scope="col" className="px-2.5 py-2">Ngày kê</th>
                      <th scope="col" className="px-2.5 py-2 text-right">Số dòng</th>
                      <th scope="col" className="px-2.5 py-2">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-staff-border">
                    {pastRx.map((p) => (
                      <tr key={p.id} className="h-10 hover:bg-staff-canvas/45">
                        <td className="px-2.5 py-1.5 font-semibold text-pe-ink tabular-nums">{p.id}</td>
                        <td className="px-2.5 py-1.5 text-pe-body">
                          {p.doctor} · {p.clinic}
                        </td>
                        <td className="px-2.5 py-1.5 text-pe-muted tabular-nums">{dmy(p.date)}</td>
                        <td className="px-2.5 py-1.5 text-right tabular-nums">{p.lines.length}</td>
                        <td className="px-2.5 py-1.5">
                          <RxStatusBadge status={p.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}

        {section === "labs" && (
          <Empty title="Chưa có kết quả xét nghiệm">
            <p>
              Chưa có kết quả xét nghiệm được chia sẻ trong dữ liệu minh họa. Hệ thống phân biệt rõ
              dữ liệu chưa có với dữ liệu đã xác nhận.
            </p>
          </Empty>
        )}
      </div>
    </div>
  );
}

interface DraftRxLine {
  slug: string;
  name: string;
  form: string;
  pack: string;
  unit: string;
  qty: string;
  usage: string;
}

/** 3. Kê đơn điện tử (Dữ liệu minh họa — phát hành vào hàng chờ dược sĩ) */
export function DemoEPrescriptionTab() {
  const { account, cabinet, visibleMedicines, patch, notify } = useStore();
  const [query, setQuery] = useState("");
  const [draftLines, setDraftLines] = useState<DraftRxLine[]>([]);
  const [note, setNote] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [issuedId, setIssuedId] = useState<string | null>(null);

  const qLower = query.trim().toLocaleLowerCase("vi");
  const matches = qLower
    ? visibleMedicines.filter((m) =>
        [m.name, m.regNo, ...m.ingredients].some((v) => v.toLocaleLowerCase("vi").includes(qLower)),
      )
    : [];

  const allergies = PROFILE.allergies;
  const activeCabinet = cabinet.filter((c) => c.status === "in_use");

  const allergyConflicts = [
    ...new Set(draftLines.flatMap((l) => allergyHits(l.slug, allergies, l.name))),
  ];
  const duplicateConflicts = duplicateIngredients([
    ...activeCabinet.map((c) => ({ slug: c.slug, status: "in_use" as const })),
    ...draftLines.map((l) => ({ slug: l.slug, status: "in_use" as const })),
  ]).filter((d) => draftLines.some((l) => getMedicine(l.slug)?.ingredients.includes(d.ingredient)));

  const canIssue = draftLines.length > 0 && allergyConflicts.length === 0;

  function addMedicine(m: Medicine) {
    if (draftLines.some((l) => l.slug === m.slug)) return;
    setDraftLines((prev) => [
      ...prev,
      {
        slug: m.slug,
        name: m.name,
        form: m.form,
        pack: m.pack,
        unit: m.unit,
        qty: "1",
        usage: "",
      },
    ]);
    setQuery("");
    setIssuedId(null);
  }

  function issuePrescription() {
    if (!canIssue) return;
    const id = `DT-BS-${Date.now().toString().slice(-4)}`;
    const nowTime = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
    const created: Prescription = {
      id,
      kind: "doctor_prescription",
      patient: PROFILE.name,
      mine: true,
      allergies: PROFILE.allergies,
      doctor: account?.name ?? "BS. Phụ trách",
      clinic: "Phòng khám Minh Họa",
      date: DEMO_TODAY,
      sentAt: `${dmy(DEMO_TODAY)}, ${nowTime}`,
      status: "pending_review",
      note: note.trim() || undefined,
      lines: draftLines.map((l) => ({
        name: l.name,
        slug: l.slug,
        strength: l.form,
        usage: l.usage.trim() || "Theo chỉ dẫn bác sĩ",
        qty: Math.max(1, Number(l.qty) || 1),
        unit: l.unit,
      })),
    };
    patch((s) => ({ prescriptions: [created, ...s.prescriptions] }));
    setIssuedId(id);
    setDraftLines([]);
    setNote("");
    setReviewing(false);
    notify(`Đã phát hành đơn minh họa ${id} sang hàng chờ dược sĩ.`);
  }

  return (
    <div className="pharmacist-split">
      {/* Left 38%: Visit context, allergies, active medicines */}
      <div className="space-y-3">
        <Card className="border-staff-border p-4 shadow-none">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold tracking-wide text-pe-muted uppercase">
                Ngữ cảnh kê đơn · Dữ liệu minh họa
              </p>
              <h2 className="mt-0.5 text-lg font-bold text-pe-ink">{PROFILE.name}</h2>
              <p className="mt-0.5 text-xs text-pe-muted">
                Người kê: {account?.name ?? "BS. Phụ trách"} · {dmy(DEMO_TODAY)}
              </p>
            </div>
            <Badge tone="amber">Dữ liệu minh họa</Badge>
          </div>

          <div className="mt-3 space-y-2.5 border-t border-staff-border pt-3 text-xs">
            <div>
              <p className="mb-1 font-semibold text-pe-ink">Dị ứng đã ghi nhận</p>
              <div className="flex flex-wrap gap-1.5">
                {allergies.length ? (
                  allergies.map((a) => (
                    <Badge key={a} tone="danger">
                      {a}
                    </Badge>
                  ))
                ) : (
                  <span className="text-pe-muted">Chưa ghi nhận</span>
                )}
              </div>
            </div>
            <div>
              <p className="mb-1 font-semibold text-pe-ink">Thuốc đang dùng ({activeCabinet.length})</p>
              <ul className="space-y-1 text-pe-body">
                {activeCabinet.map((c) => (
                  <li key={c.id}>{getMedicine(c.slug)?.name ?? c.slug}</li>
                ))}
              </ul>
            </div>
          </div>
        </Card>

        {issuedId && (
          <Notice tone="teal" title={`Đã phát hành đơn ${issuedId}`}>
            Đơn điện tử minh họa đã vào hàng chờ duyệt của dược sĩ với trạng thái{" "}
            <strong>Chờ duyệt</strong>. Duyệt đơn và chọn lô FEFO thực hiện tại workspace dược sĩ.
          </Notice>
        )}
      </div>

      {/* Right 62%: Standard drug catalog, line items, safety alerts, footer bar */}
      <div className="flex min-w-0 flex-col overflow-hidden rounded-card border border-staff-border bg-staff-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-staff-border bg-staff-canvas/60 px-3.5 py-2.5">
          <strong className="text-sm font-bold text-pe-ink">Soạn đơn thuốc điện tử</strong>
          <span className="text-xs font-medium text-pe-muted tabular-nums">
            {draftLines.length} dòng thuốc
          </span>
        </div>

        <div className="space-y-3 p-3.5">
          {/* 3-level Staff Portal Clinical Alert Banner */}
          {allergyConflicts.length > 0 && (
            <Notice tone="danger" title={`Cần xử lý — Dị ứng hoạt chất: ${allergyConflicts.join(", ")}`}>
              Không thể phát hành đơn khi còn thuốc trùng dị ứng đã ghi nhận của người bệnh.
            </Notice>
          )}
          {duplicateConflicts.map((d) => (
            <div key={d.ingredient} className="safety-callout my-0!">
              <p className="flex items-center gap-1.5 text-xs font-bold text-pe-callout-ink">
                <AlertTriangle aria-hidden className="size-3.5 shrink-0" />
                Cần đối chiếu — Trùng hoạt chất: {d.ingredient}
              </p>
              <p className="mt-0.5 text-[13px] leading-5 text-pe-callout-ink">
                Xuất hiện trong {d.names.join(" và ")}. Bác sĩ cân nhắc liều tổng và ghi lời dặn rõ.
              </p>
            </div>
          ))}
          {draftLines.length > 0 && allergyConflicts.length === 0 && duplicateConflicts.length === 0 && (
            <div className="flex items-start gap-2 rounded-field border border-pe-teal/25 bg-pe-teal-soft px-3 py-2 text-xs text-pe-teal-dark">
              <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>
                <strong>Lưu ý:</strong> Chưa phát hiện xung đột dị ứng hoặc trùng hoạt chất trên
                danh mục minh họa. Bác sĩ tự xác nhận từng dòng thuốc trước khi phát hành.
              </span>
            </div>
          )}

          {/* Search standard catalog */}
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-pe-muted"
            />
            <input
              className="field min-h-10 rounded-lg border-staff-border py-1.5 pr-3 pl-9 text-sm"
              placeholder="Tìm thuốc trong danh mục chuẩn theo tên hoặc hoạt chất..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query.trim() && (
              <div className="absolute right-0 left-0 z-20 mt-1 max-h-56 overflow-y-auto rounded-field border border-staff-border bg-white shadow-elevated">
                {!matches.length ? (
                  <p className="px-3 py-2 text-xs text-pe-muted">Không có thuốc phù hợp.</p>
                ) : (
                  <ul className="divide-y divide-staff-border text-xs">
                    {matches.map((m) => (
                      <li key={m.slug}>
                        <button
                          type="button"
                          onClick={() => addMedicine(m)}
                          className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-pe-teal-soft"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-pe-ink">{m.name}</p>
                            <p className="truncate text-pe-muted">
                              {m.ingredients.join(", ")} · {m.form} · {m.pack}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <RxBadge rx={m.rx} />
                            <span className="inline-flex items-center gap-0.5 font-semibold text-pe-teal">
                              <Plus aria-hidden className="size-3.5" /> Thêm
                            </span>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Draft lines */}
          {!draftLines.length ? (
            <Empty title="Chưa có dòng thuốc nào trong đơn nháp">
              <p>Tìm và thêm thuốc từ danh mục phía trên để bắt đầu soạn đơn.</p>
            </Empty>
          ) : (
            <div className="space-y-2">
              {draftLines.map((line) => (
                <div
                  key={line.slug}
                  className="grid gap-2 rounded-field border border-staff-border bg-staff-canvas/45 p-2.5 sm:grid-cols-[1fr_88px_auto]"
                >
                  <div className="min-w-0 self-center">
                    <p className="truncate text-sm font-semibold text-pe-ink">{line.name}</p>
                    <p className="text-xs text-pe-muted">
                      {line.form} · {line.pack}
                    </p>
                  </div>
                  <input
                    type="number"
                    min={1}
                    aria-label={`Số lượng cho ${line.name}`}
                    className="field min-h-9 px-2 py-1 text-right text-sm tabular-nums"
                    value={line.qty}
                    onChange={(e) =>
                      setDraftLines((prev) =>
                        prev.map((x) => (x.slug === line.slug ? { ...x, qty: e.target.value } : x)),
                      )
                    }
                  />
                  <button
                    type="button"
                    aria-label={`Xóa ${line.name}`}
                    onClick={() => setDraftLines((prev) => prev.filter((x) => x.slug !== line.slug))}
                    className="btn btn-outline min-h-9 px-2.5 py-1"
                  >
                    <Trash2 aria-hidden className="size-4" />
                  </button>
                  <input
                    className="field min-h-9 px-3 py-1 text-xs sm:col-span-3"
                    placeholder="Hướng dẫn sử dụng (liều mỗi lần, số lần/ngày, thời điểm dùng...)"
                    value={line.usage}
                    onChange={(e) =>
                      setDraftLines((prev) =>
                        prev.map((x) => (x.slug === line.slug ? { ...x, usage: e.target.value } : x)),
                      )
                    }
                  />
                </div>
              ))}
            </div>
          )}

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-pe-ink">Lời dặn bác sĩ</span>
            <textarea
              rows={2}
              className="field min-h-12 text-sm"
              placeholder="Lưu ý theo dõi, tái khám hoặc dấu hiệu cần đi khám lại..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>

          {reviewing && draftLines.length > 0 && (
            <div className="rounded-field border border-pe-teal/30 bg-pe-teal-soft/45 p-3 text-xs text-pe-ink">
              <p className="font-bold">Xem lại trước khi xác nhận đơn</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                {draftLines.map((l) => (
                  <li key={l.slug}>
                    <strong>{l.name}</strong> — {l.qty} {l.unit} · {l.usage || "Theo chỉ dẫn bác sĩ"}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Pinned footer bar: Lưu nháp · Xem lại · Xác nhận đơn */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-staff-border bg-staff-canvas/85 px-3.5 py-2.5">
          <button
            type="button"
            disabled={!draftLines.length}
            onClick={() => notify("Đã lưu nháp đơn thuốc (dữ liệu minh họa trong phiên).")}
            className="btn btn-outline min-h-9 px-3.5 py-1.5 text-xs"
          >
            Lưu nháp
          </button>
          <button
            type="button"
            disabled={!draftLines.length}
            onClick={() => setReviewing((v) => !v)}
            className="btn btn-outline min-h-9 px-3.5 py-1.5 text-xs"
          >
            {reviewing ? "Ẩn xem lại" : "Xem lại"}
          </button>
          <button
            type="button"
            disabled={!canIssue}
            onClick={issuePrescription}
            className="btn btn-approve min-h-9 px-4 py-1.5 text-sm"
          >
            <Check aria-hidden className="size-4" /> Xác nhận đơn
          </button>
        </div>
      </div>
    </div>
  );
}

/** 4. Hẹn tái khám và theo dõi sau điều trị (Dữ liệu minh họa) */
export function DemoFollowUpTab({ sharedSchedule }: { sharedSchedule: boolean }) {
  const { appointments, reminders, patch, notify } = useStore();
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [filter, setFilter] = useState<"all" | "upcoming" | "done">("all");
  const [selectedId, setSelectedId] = useState<string | null>(appointments[0]?.id ?? null);

  const [newPlace, setNewPlace] = useState("Phòng khám Minh Họa");
  const [newDate, setNewDate] = useState("2027-01-10");
  const [newReason, setNewReason] = useState("");
  const [rescheduleDate, setRescheduleDate] = useState("");

  const filtered = appointments.filter((a) => {
    const done = completedIds.includes(a.id);
    if (filter === "upcoming") return !done;
    if (filter === "done") return done;
    return true;
  });

  const active = filtered.find((a) => a.id === selectedId) ?? filtered[0] ?? null;
  const activeDone = active ? completedIds.includes(active.id) : false;

  const takenCount = reminders.filter((r) => r.today === "taken").length;
  const skippedCount = reminders.filter((r) => r.today === "skipped").length;
  const pendingCount = reminders.filter((r) => r.today === "pending").length;

  function createAppointment(e: React.FormEvent) {
    e.preventDefault();
    if (!newReason.trim() || !newDate) return;
    const id = `TK-${Date.now().toString().slice(-4)}`;
    patch((s) => ({
      appointments: [
        { id, place: newPlace.trim() || "Phòng khám Minh Họa", reason: newReason.trim(), date: newDate, remind: true },
        ...s.appointments,
      ],
    }));
    setSelectedId(id);
    setNewReason("");
    notify("Đã tạo lịch tái khám minh họa.");
  }

  function saveReschedule() {
    if (!active || !rescheduleDate) return;
    patch((s) => ({
      appointments: s.appointments.map((a) =>
        a.id === active.id ? { ...a, date: rescheduleDate } : a,
      ),
    }));
    setRescheduleDate("");
    notify("Đã đổi ngày tái khám minh họa.");
  }

  return (
    <div className="pharmacist-split">
      {/* Left 38%: Upcoming appointments + create form */}
      <div className="space-y-3">
        <div className="space-y-2.5 rounded-card border border-staff-border bg-staff-surface p-3">
          <div className="flex items-center justify-between gap-2 border-b border-staff-border pb-2">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-pe-ink">Lịch tái khám</h2>
              <span className="rounded-full bg-pe-teal-soft px-2 py-0.5 text-xs font-bold text-pe-teal tabular-nums">
                {appointments.length}
              </span>
            </div>
            <Badge tone="amber">Dữ liệu minh họa</Badge>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lọc lịch tái khám">
            {(
              [
                ["all", "Tất cả"],
                ["upcoming", "Sắp tới"],
                ["done", "Đã hoàn tất"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={cx(
                  "inline-flex min-h-8 items-center rounded-full px-2.5 text-xs font-semibold transition-colors",
                  filter === id
                    ? "bg-pe-teal text-white"
                    : "bg-staff-canvas text-pe-body hover:bg-pe-teal-soft hover:text-pe-teal",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {!filtered.length ? (
            <p className="py-5 text-center text-xs text-pe-muted">Không có lịch hẹn ở mục này.</p>
          ) : (
            <div className="space-y-2">
              {filtered.map((a) => {
                const done = completedIds.includes(a.id);
                const isCur = a.id === active?.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelectedId(a.id)}
                    aria-pressed={isCur}
                    className={cx(
                      "w-full rounded-field border px-3 py-2 text-left transition-colors",
                      isCur
                        ? "border-2! border-pe-teal! bg-pe-teal-soft/35"
                        : "border-staff-border bg-staff-surface hover:border-pe-teal/55",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong className="truncate text-[13px] font-bold text-pe-ink">{a.reason}</strong>
                      <Badge tone={done ? "gray" : "teal"}>{done ? "Hoàn tất" : "Sắp tới"}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-pe-muted tabular-nums">
                      {a.place} · {dmy(a.date)}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <Card className="border-staff-border p-3.5 shadow-none">
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-pe-ink">
            <CalendarClock aria-hidden className="size-4 text-pe-teal" />
            Tạo lịch tái khám mới
          </h3>
          <form onSubmit={createAppointment} className="space-y-2">
            <input
              className="field min-h-9 py-1.5 text-xs"
              placeholder="Cơ sở / kênh tái khám"
              value={newPlace}
              onChange={(e) => setNewPlace(e.target.value)}
            />
            <input
              type="date"
              className="field min-h-9 py-1.5 text-xs tabular-nums"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
            />
            <input
              className="field min-h-9 py-1.5 text-xs"
              placeholder="Nội dung cần theo dõi / lý do tái khám..."
              value={newReason}
              onChange={(e) => setNewReason(e.target.value)}
            />
            <button
              type="submit"
              disabled={!newReason.trim()}
              className="btn btn-primary min-h-9 w-full py-1.5 text-xs"
            >
              <Plus aria-hidden className="size-3.5" /> Tạo lịch
            </button>
          </form>
        </Card>
      </div>

      {/* Right 62%: Selected follow-up details + adherence + actions */}
      <div className="min-w-0 space-y-3">
        {!active ? (
          <Empty title="Chưa chọn lịch tái khám" />
        ) : (
          <Card className="border-staff-border p-4 shadow-none">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-staff-border pb-3">
              <div>
                <p className="text-xs font-semibold tracking-wide text-pe-muted uppercase">
                  Theo dõi sau điều trị · {active.id}
                </p>
                <h2 className="mt-0.5 text-lg font-bold text-pe-ink">{active.reason}</h2>
                <p className="mt-0.5 text-xs text-pe-muted tabular-nums">
                  {PROFILE.name} · {active.place} · Ngày {dmy(active.date)}
                </p>
              </div>
              <Badge tone={activeDone ? "gray" : "teal"}>
                {activeDone ? "Đã hoàn tất" : "Đang theo dõi"}
              </Badge>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex flex-wrap items-end gap-2">
                <label className="min-w-[180px]">
                  <span className="mb-1 block text-xs font-semibold text-pe-ink">Đổi ngày hẹn</span>
                  <input
                    type="date"
                    className="field min-h-9 py-1.5 text-xs tabular-nums"
                    value={rescheduleDate}
                    onChange={(e) => setRescheduleDate(e.target.value)}
                  />
                </label>
                <button
                  type="button"
                  disabled={!rescheduleDate}
                  onClick={saveReschedule}
                  className="btn btn-outline min-h-9 px-3.5 py-1.5 text-xs"
                >
                  Đổi lịch
                </button>
                {!activeDone && (
                  <button
                    type="button"
                    onClick={() => {
                      setCompletedIds((prev) => [...prev, active.id]);
                      notify("Đã hoàn tất theo dõi (dữ liệu minh họa).");
                    }}
                    className="btn btn-approve min-h-9 px-3.5 py-1.5 text-xs"
                  >
                    <Check aria-hidden className="size-3.5" /> Hoàn tất theo dõi
                  </button>
                )}
              </div>
            </div>
          </Card>
        )}

        {sharedSchedule ? (
          <Card className="border-staff-border p-4 shadow-none">
            <h3 className="mb-3 text-sm font-bold text-pe-ink">
              Báo cáo tuân thủ đã chia sẻ (Dữ liệu minh họa)
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="flex items-center gap-3 rounded-field border border-staff-border bg-pe-success-soft/50 p-3">
                <CheckCircle2 aria-hidden className="size-5 shrink-0 text-pe-success" />
                <div>
                  <p className="text-xs text-pe-muted">Đã uống</p>
                  <p className="text-xl font-bold text-pe-success tabular-nums">{takenCount}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-field border border-staff-border bg-pe-danger-soft/50 p-3">
                <AlertTriangle aria-hidden className="size-5 shrink-0 text-pe-danger" />
                <div>
                  <p className="text-xs text-pe-muted">Bỏ lỡ</p>
                  <p className="text-xl font-bold text-pe-danger tabular-nums">{skippedCount}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-field border border-staff-border bg-pe-amber-soft/50 p-3">
                <Clock aria-hidden className="size-5 shrink-0 text-pe-amber" />
                <div>
                  <p className="text-xs text-pe-muted">Đang chờ</p>
                  <p className="text-xl font-bold text-pe-ink tabular-nums">{pendingCount}</p>
                </div>
              </div>
            </div>
          </Card>
        ) : (
          <Notice tone="tint" title="Chưa bật chia sẻ lịch uống">
            Bệnh nhân chưa bật chia sẻ báo cáo tuân thủ cho bác sĩ.
          </Notice>
        )}
      </div>
    </div>
  );
}
