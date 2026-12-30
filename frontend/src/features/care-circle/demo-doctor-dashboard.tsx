"use client";

import { useMemo, useState } from "react";
import { Badge, Card, Empty } from "@/components/ui";
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  Camera,
  CheckCircle2,
  Clock,
  FileText,
  Pill,
  Play,
  Plus,
  Search,
  ShieldAlert,
  Stethoscope,
} from "@/components/ui/icons";
import { cx } from "@/lib/utils";
import { useStore } from "@/store";

export type DemoQueueStatus = "waiting" | "lab_ready" | "telehealth" | "completed";
export type DemoQueueTag = "Khám mới" | "Tái khám" | "Mãn tính" | "Ưu tiên";

export interface DemoQueuePatient {
  id: string;
  orderNo: string;
  time: string;
  name: string;
  age: number;
  gender: "Nam" | "Nữ";
  tag: DemoQueueTag;
  channel: "clinic" | "telehealth";
  reason: string;
  vitals: string;
  abnormal?: boolean;
  abnormalNote?: string;
  status: DemoQueueStatus;
  waitMinutes?: number;
  symptomSummary?: string;
}

const INITIAL_DEMO_QUEUE: DemoQueuePatient[] = [
  {
    id: "bn-01",
    orderNo: "#01",
    time: "09:00",
    name: "Nguyễn Minh An",
    age: 22,
    gender: "Nam",
    tag: "Ưu tiên",
    channel: "clinic",
    reason: "Đau thượng vị 3 ngày, buồn nôn nhẹ",
    vitals: "HA: 158/96 mmHg • Mạch: 98",
    abnormal: true,
    abnormalNote: "Huyết áp tăng cao",
    status: "waiting",
    waitMinutes: 12,
  },
  {
    id: "bn-02",
    orderNo: "#02",
    time: "09:15",
    name: "Trần Thị Lan",
    age: 58,
    gender: "Nữ",
    tag: "Mãn tính",
    channel: "clinic",
    reason: "Kiểm tra đường huyết định kỳ",
    vitals: "HbA1c: 9.2% • Đường đói: 11.4 mmol/L",
    abnormal: true,
    abnormalNote: "Đường huyết vượt ngưỡng",
    status: "lab_ready",
    waitMinutes: 9,
  },
  {
    id: "bn-03",
    orderNo: "#03",
    time: "09:30",
    name: "Lê Hoàng Nam",
    age: 31,
    gender: "Nam",
    tag: "Khám mới",
    channel: "telehealth",
    reason: "Ho khan kéo dài 5 ngày, sốt nhẹ về chiều",
    vitals: "Nhiệt độ tự đo: 37.8°C • SpO2: 98%",
    status: "telehealth",
    waitMinutes: 4,
    symptomSummary: "Ho khan không đờm từ thứ Tư, rát họng nhẹ khi nói nhiều, chưa dùng kháng sinh.",
  },
  {
    id: "bn-04",
    orderNo: "#04",
    time: "09:40",
    name: "Phạm Thu Hà",
    age: 45,
    gender: "Nữ",
    tag: "Tái khám",
    channel: "clinic",
    reason: "Đọc kết quả siêu âm tuyến giáp",
    vitals: "HA: 122/78 mmHg • Mạch: 76",
    status: "lab_ready",
    waitMinutes: 7,
  },
  {
    id: "bn-05",
    orderNo: "#05",
    time: "09:50",
    name: "Vũ Quốc Khánh",
    age: 64,
    gender: "Nam",
    tag: "Mãn tính",
    channel: "telehealth",
    reason: "Chóng mặt nhẹ buổi sáng sau uống thuốc HA",
    vitals: "HA tự đo: 162/98 mmHg • Mạch: 84",
    abnormal: true,
    abnormalNote: "HA tại nhà vượt ngưỡng",
    status: "telehealth",
    waitMinutes: 3,
    symptomSummary: "Sáng nay đo 2 lần đều trên 160/95, kèm hoa mắt thoáng qua khi đứng dậy.",
  },
  {
    id: "bn-06",
    orderNo: "#06",
    time: "10:00",
    name: "Đỗ Bảo Ngọc",
    age: 27,
    gender: "Nữ",
    tag: "Khám mới",
    channel: "clinic",
    reason: "Đau đầu căng cơ 2 ngày, mất ngủ",
    vitals: "HA: 118/74 mmHg • Mạch: 72",
    status: "waiting",
    waitMinutes: 6,
  },
  {
    id: "bn-07",
    orderNo: "#07",
    time: "10:15",
    name: "Bùi Đức Mạnh",
    age: 39,
    gender: "Nam",
    tag: "Tái khám",
    channel: "clinic",
    reason: "Đọc kết quả xét nghiệm mỡ máu",
    vitals: "LDL-C: 3.4 mmol/L • HA: 130/85 mmHg",
    status: "lab_ready",
    waitMinutes: 5,
  },
  {
    id: "bn-08",
    orderNo: "#08",
    time: "10:30",
    name: "Ngô Minh Thư",
    age: 24,
    gender: "Nữ",
    tag: "Tái khám",
    channel: "telehealth",
    reason: "Theo dõi viêm mũi dị ứng theo mùa",
    vitals: "Không sốt • Đỡ nghẹt mũi ban đêm",
    status: "telehealth",
    symptomSummary: "Đang dùng xịt mũi theo đơn cũ, muốn hỏi cách giảm dần liều.",
  },
  {
    id: "bn-09",
    orderNo: "#09",
    time: "08:15",
    name: "Hoàng Gia Huy",
    age: 33,
    gender: "Nam",
    tag: "Khám mới",
    channel: "clinic",
    reason: "Đau họng cấp không sốt",
    vitals: "HA: 120/80 mmHg • T: 36.7°C",
    status: "completed",
  },
  {
    id: "bn-10",
    orderNo: "#10",
    time: "08:30",
    name: "Mai Phương Linh",
    age: 29,
    gender: "Nữ",
    tag: "Tái khám",
    channel: "clinic",
    reason: "Tái khám viêm dạ dày sau 2 tuần",
    vitals: "HA: 115/75 mmHg • Mạch: 74",
    status: "completed",
  },
];

const CHRONIC_FOLLOWUPS = [
  {
    id: "mt-01",
    name: "Trần Thị Lan (58t)",
    condition: "Đái tháo đường type 2",
    note: "Đường huyết sáng 11.4 mmol/L • Sắp hết thuốc sau 3 ngày",
    urgent: true,
  },
  {
    id: "mt-02",
    name: "Vũ Quốc Khánh (64t)",
    condition: "Tăng huyết áp",
    note: "HA tự đo 162/98 mmHg • Cần rà soát lại phác đồ",
    urgent: true,
  },
  {
    id: "mt-03",
    name: "Nguyễn Văn Sơn (52t)",
    condition: "Rối loạn lipid máu",
    note: "Còn 5 ngày thuốc theo đơn cũ • Nhắc hẹn tái khám",
    urgent: false,
  },
];

const ICD10_CODES = [
  { code: "I10", label: "Tăng huyết áp vô căn (nguyên phát)" },
  { code: "E11", label: "Đái tháo đường không phụ thuộc insulin (type 2)" },
  { code: "K29.7", label: "Viêm dạ dày, không đặc hiệu" },
  { code: "J30.4", label: "Viêm mũi dị ứng, không đặc hiệu" },
  { code: "J02.9", label: "Viêm họng cấp, không đặc hiệu" },
  { code: "R51", label: "Đau đầu" },
  { code: "R05", label: "Ho" },
  { code: "E78.5", label: "Tăng lipid máu, không đặc hiệu" },
];

type QueueTabFilter = "all" | "waiting" | "lab_ready" | "telehealth" | "abnormal" | "completed";

const TAG_TONE: Record<DemoQueueTag, "teal" | "amber" | "gray" | "danger"> = {
  "Khám mới": "teal",
  "Tái khám": "gray",
  "Mãn tính": "amber",
  "Ưu tiên": "danger",
};

const STATUS_META: Record<DemoQueueStatus, { label: string; tone: "amber" | "teal" | "gray" }> = {
  waiting: { label: "Đang chờ khám", tone: "amber" },
  lab_ready: { label: "Có kết quả XN", tone: "teal" },
  telehealth: { label: "Khám từ xa", tone: "teal" },
  completed: { label: "Đã hoàn thành", tone: "gray" },
};

export function DemoDoctorDashboardQueue({
  onStartExam,
  onOpenTelehealth,
  onOpenPrescribe,
  onOpenRecords,
  onOpenFollowUps,
}: {
  onStartExam?: (patient: DemoQueuePatient) => void;
  onOpenTelehealth?: (patient: DemoQueuePatient | null) => void;
  onOpenPrescribe: () => void;
  onOpenRecords: () => void;
  onOpenFollowUps: () => void;
}) {
  const { notify } = useStore();
  const [queue, setQueue] = useState<DemoQueuePatient[]>(INITIAL_DEMO_QUEUE);
  const [filter, setFilter] = useState<QueueTabFilter>("all");
  const [deviceCheck, setDeviceCheck] = useState<"idle" | "ok">("idle");
  const [icdOpen, setIcdOpen] = useState(false);
  const [icdQuery, setIcdQuery] = useState("");

  const waitingCount = queue.filter((p) => p.status === "waiting" || p.status === "telehealth").length;
  const maxWait = Math.max(
    0,
    ...queue.filter((p) => p.status === "waiting" || p.status === "telehealth").map((p) => p.waitMinutes ?? 0),
  );
  const telehealthItems = queue.filter((p) => p.status === "telehealth");
  const labReadyCount = queue.filter((p) => p.status === "lab_ready").length;
  const abnormalCount = queue.filter((p) => p.abnormal && p.status !== "completed").length;
  const completedCount = queue.filter((p) => p.status === "completed").length;

  // Shift totals reflect 10 prior completed + live completed count in demo shift
  const shiftTotal = 18;
  const shiftCompleted = 10 + completedCount;
  const shiftPct = Math.min(100, Math.round((shiftCompleted / shiftTotal) * 100));

  const nextTele = telehealthItems[0] ?? null;

  const filtered = useMemo(() => {
    const list = queue.filter((p) => {
      if (filter === "waiting") return p.status === "waiting" || p.status === "telehealth";
      if (filter === "lab_ready") return p.status === "lab_ready";
      if (filter === "telehealth") return p.channel === "telehealth" && p.status !== "completed";
      if (filter === "abnormal") return !!p.abnormal && p.status !== "completed";
      if (filter === "completed") return p.status === "completed";
      return true;
    });
    return [...list].sort((a, b) => {
      const rank = (x: DemoQueuePatient) => (x.status === "completed" ? 2 : x.abnormal ? 0 : 1);
      return rank(a) - rank(b) || a.time.localeCompare(b.time);
    });
  }, [filter, queue]);

  const icdMatches = useMemo(() => {
    const q = icdQuery.trim().toLowerCase();
    if (!q) return ICD10_CODES;
    return ICD10_CODES.filter(
      (x) => x.code.toLowerCase().includes(q) || x.label.toLowerCase().includes(q),
    );
  }, [icdQuery]);

  function handleAction(patient: DemoQueuePatient) {
    if (patient.status === "completed") {
      onOpenRecords();
      return;
    }
    notify(
      patient.status === "lab_ready"
        ? `Mở kết quả & kê đơn cho ${patient.name} (dữ liệu minh họa).`
        : `Bắt đầu khám cho ${patient.name} (dữ liệu minh họa).`,
    );
    if (onStartExam) {
      onStartExam(patient);
    } else {
      onOpenPrescribe();
    }
  }

  function markCompleted(id: string) {
    setQueue((prev) => prev.map((p) => (p.id === id ? { ...p, status: "completed" } : p)));
    notify("Đã đánh dấu hoàn thành ca khám (dữ liệu minh họa).");
  }

  return (
    <div className="space-y-3">
      {/* Row 1: Top KPI & Alert Strip (4 clickable cards) */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => setFilter("waiting")}
          className={cx(
            "flex flex-col justify-between rounded-card border bg-staff-surface p-3.5 text-left transition-colors hover:border-pe-teal",
            filter === "waiting" ? "border-2! border-pe-teal!" : "border-staff-border",
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-pe-muted">Bệnh nhân đang chờ khám</span>
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-pe-amber-soft text-pe-amber">
              <Clock aria-hidden className="size-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-pe-ink tabular-nums">{waitingCount} bệnh nhân</p>
          <p className="mt-1 text-xs text-pe-muted tabular-nums">
            Chờ lâu nhất: {maxWait} phút · Dữ liệu minh họa
          </p>
        </button>

        <div
          className={cx(
            "flex flex-col justify-between rounded-card border bg-staff-surface p-3.5 text-left transition-colors",
            filter === "telehealth" ? "border-2! border-pe-teal!" : "border-staff-border",
          )}
        >
          <button
            type="button"
            onClick={() => setFilter("telehealth")}
            className="w-full text-left"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-semibold text-pe-muted">Lịch hẹn Telehealth sắp tới</span>
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-pe-teal-soft text-pe-teal">
                <Camera aria-hidden className="size-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-pe-teal tabular-nums">
              {telehealthItems.length} ca
            </p>
            <p className="mt-1 text-xs text-pe-muted">Trong 15–30 phút tới</p>
          </button>
          <button
            type="button"
            onClick={() => {
              if (onOpenTelehealth) {
                onOpenTelehealth(nextTele);
              } else {
                setFilter("telehealth");
                notify("Đang mở danh sách phòng khám ảo (dữ liệu minh họa).");
              }
            }}
            className="btn btn-primary mt-2.5 min-h-8 w-full px-3 py-1 text-xs"
          >
            <Play aria-hidden className="size-3.5" /> Vào phòng khám ảo
          </button>
        </div>

        <button
          type="button"
          onClick={() => setFilter("lab_ready")}
          className={cx(
            "flex flex-col justify-between rounded-card border bg-staff-surface p-3.5 text-left transition-colors hover:border-pe-teal",
            filter === "lab_ready" ? "border-2! border-pe-teal!" : "border-staff-border",
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-pe-muted">Kết quả cận lâm sàng mới trả về</span>
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-pe-tint text-pe-cyan">
              <FileText aria-hidden className="size-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-pe-ink tabular-nums">
            {labReadyCount} kết quả mới
          </p>
          <p className="mt-1 text-xs text-pe-muted">Cần bác sĩ đọc và kết luận ngay</p>
        </button>

        <button
          type="button"
          onClick={() => setFilter("abnormal")}
          className={cx(
            "flex flex-col justify-between rounded-card border p-3.5 text-left transition-colors hover:border-pe-danger",
            filter === "abnormal"
              ? "border-2! border-pe-danger! bg-pe-danger-soft/75"
              : "border-pe-danger/40 bg-pe-danger-soft/45",
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-bold text-pe-danger">
              Sinh hiệu / Cận lâm sàng bất thường
            </span>
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-pe-danger text-white">
              <ShieldAlert aria-hidden className="size-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-pe-danger tabular-nums">
            {abnormalCount} ca cảnh báo
          </p>
          <p className="mt-1 text-xs font-medium text-pe-danger">Ưu tiên gọi vào khám trước</p>
        </button>
      </div>

      {/* Row 2: Main 2-Column Work Area (68% / 32%) */}
      <div className="grid items-start gap-3 xl:grid-cols-[68fr_32fr]">
        {/* Left Column (68%): Live Patient Queue */}
        <section
          aria-label="Hàng đợi Khám bệnh và Lịch hẹn"
          className="min-w-0 rounded-card border border-staff-border bg-staff-surface p-3.5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-pe-ink">Hàng đợi Khám bệnh &amp; Lịch hẹn</h2>
              <Badge tone="amber">Dữ liệu minh họa</Badge>
            </div>
            <span className="text-xs text-pe-muted tabular-nums">
              Hiển thị {filtered.length}/{queue.length} ca
            </span>
          </div>

          {/* Quick filter tabs */}
          <div
            role="group"
            aria-label="Lọc hàng đợi khám bệnh"
            className="mb-3 flex flex-wrap gap-1.5 border-b border-staff-border pb-3"
          >
            {(
              [
                ["all", "Tất cả", queue.length],
                ["waiting", "Đang chờ khám", waitingCount],
                ["lab_ready", "Có kết quả XN", labReadyCount],
                ["telehealth", "Khám từ xa", telehealthItems.length],
                ["abnormal", "Cảnh báo đỏ", abnormalCount],
                ["completed", "Đã hoàn thành", completedCount],
              ] as const
            ).map(([id, label, count]) => {
              const active = filter === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(id)}
                  className={cx(
                    "inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                    active
                      ? id === "abnormal"
                        ? "bg-pe-danger text-white"
                        : "bg-pe-teal text-white"
                      : id === "abnormal" && count > 0
                        ? "bg-pe-danger-soft text-pe-danger hover:bg-pe-danger/15"
                        : "bg-staff-canvas text-pe-body hover:bg-pe-teal-soft hover:text-pe-teal",
                  )}
                >
                  <span>{label}</span>
                  <span className="tabular-nums">({count})</span>
                </button>
              );
            })}
          </div>

          {!filtered.length ? (
            <Empty title="Không có bệnh nhân ở bộ lọc này">
              <p>Chuyển sang tab Tất cả để xem lại toàn bộ hàng đợi trong ca.</p>
            </Empty>
          ) : (
            <div className="overflow-x-auto rounded-field border border-staff-border">
              <table className="w-full min-w-[660px] border-collapse text-left text-[13px]">
                <thead className="bg-staff-canvas">
                  <tr className="border-b border-staff-border text-xs font-semibold tracking-wide text-pe-muted uppercase">
                    <th scope="col" className="px-2.5 py-2">STT / Giờ</th>
                    <th scope="col" className="px-2.5 py-2">Bệnh nhân</th>
                    <th scope="col" className="px-2.5 py-2">Lý do khám / Sinh hiệu</th>
                    <th scope="col" className="px-2.5 py-2 text-right">Trạng thái &amp; Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-staff-border">
                  {filtered.map((p) => {
                    const isCritical = !!p.abnormal && p.status !== "completed";
                    return (
                      <tr
                        key={p.id}
                        className={cx(
                          "align-top transition-colors",
                          isCritical ? "bg-pe-danger-soft/35 hover:bg-pe-danger-soft/55" : "hover:bg-staff-canvas/45",
                        )}
                      >
                        <td className="px-2.5 py-2.5 whitespace-nowrap tabular-nums">
                          <span className="block font-bold text-pe-ink">
                            {p.orderNo} · {p.time}
                          </span>
                          <span className="mt-0.5 block text-xs text-pe-muted">
                            {p.channel === "telehealth" ? "Video call" : "Phòng khám"}
                          </span>
                        </td>

                        <td className="px-2.5 py-2.5">
                          <p className="font-bold text-pe-ink">
                            {p.name}{" "}
                            <span className="font-normal text-pe-muted tabular-nums">
                              ({p.age}t, {p.gender})
                            </span>
                          </p>
                          <div className="mt-1 flex flex-wrap gap-1">
                            <Badge tone={TAG_TONE[p.tag]}>{p.tag}</Badge>
                            {isCritical && <Badge tone="danger">Cảnh báo</Badge>}
                          </div>
                        </td>

                        <td className="px-2.5 py-2.5">
                          <p className="font-medium text-pe-ink">{p.reason}</p>
                          <p
                            className={cx(
                              "mt-0.5 text-xs tabular-nums",
                              isCritical ? "font-semibold text-pe-danger" : "text-pe-muted",
                            )}
                          >
                            {p.vitals}
                            {isCritical && p.abnormalNote ? ` · ${p.abnormalNote}` : ""}
                          </p>
                        </td>

                        <td className="px-2.5 py-2.5 text-right whitespace-nowrap">
                          <div className="flex flex-col items-end gap-1.5">
                            <Badge tone={STATUS_META[p.status].tone}>
                              {STATUS_META[p.status].label}
                            </Badge>
                            <div className="flex flex-wrap justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleAction(p)}
                                className={cx(
                                  "btn min-h-8 px-2.5 py-1 text-xs",
                                  p.status === "completed"
                                    ? "btn-outline"
                                    : p.status === "lab_ready"
                                      ? "btn-prescription"
                                      : "btn-primary",
                                )}
                              >
                                {p.status === "completed"
                                  ? "Xem lại"
                                  : p.status === "lab_ready"
                                    ? "Đọc KQ & Kê đơn"
                                    : "Bắt đầu khám"}
                              </button>
                              {p.status !== "completed" && (
                                <button
                                  type="button"
                                  onClick={() => markCompleted(p.id)}
                                  title="Đánh dấu hoàn thành"
                                  aria-label={`Đánh dấu hoàn thành cho ${p.name}`}
                                  className="grid size-8 place-items-center rounded-full border border-staff-border bg-white text-pe-success hover:bg-pe-success-soft"
                                >
                                  <CheckCircle2 aria-hidden className="size-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right Column (32%): 3 Clinical Support & Shift Progress Blocks */}
        <div className="min-w-0 space-y-3">
          {/* Block 1: Next Teleconsultation Card */}
          <Card className="border-staff-border p-3.5 shadow-none">
            <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-staff-border pb-2">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-pe-ink">
                <Camera aria-hidden className="size-4 text-pe-teal" />
                Ca tư vấn Video Call kế tiếp
              </h3>
              {nextTele && <Badge tone="teal">{nextTele.time}</Badge>}
            </div>

            {!nextTele ? (
              <p className="text-xs text-pe-muted">Không còn ca tư vấn trực tuyến nào đang chờ.</p>
            ) : (
              <div className="space-y-2.5">
                <div>
                  <p className="text-sm font-bold text-pe-ink">
                    {nextTele.name}{" "}
                    <span className="font-normal text-pe-muted tabular-nums">
                      ({nextTele.age}t, {nextTele.gender})
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-pe-body">
                    {nextTele.symptomSummary ?? nextTele.reason}
                  </p>
                </div>

                {deviceCheck === "ok" && (
                  <p className="rounded-lg bg-pe-success-soft px-2.5 py-1.5 text-xs font-medium text-pe-success">
                    Mô phỏng kiểm tra Mic/Cam: Sẵn sàng kết nối (dữ liệu minh họa).
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDeviceCheck("ok");
                      notify("Đã kiểm tra Mic/Cam mô phỏng (dữ liệu minh họa).");
                    }}
                    className="btn btn-outline min-h-9 px-2.5 py-1 text-xs"
                  >
                    Kiểm tra Mic/Cam
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenTelehealth) {
                        onOpenTelehealth(nextTele);
                      } else {
                        handleAction(nextTele);
                      }
                    }}
                    className="btn btn-primary min-h-9 px-2.5 py-1 text-xs"
                  >
                    Kết nối ngay
                  </button>
                </div>
              </div>
            )}
          </Card>

          {/* Block 2: Chronic Patients Follow-up Reminders */}
          <Card className="border-staff-border p-3.5 shadow-none">
            <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-staff-border pb-2">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-pe-ink">
                <Bell aria-hidden className="size-4 text-pe-amber" />
                Mãn tính cần nhắc tái khám
              </h3>
              <span className="rounded-full bg-pe-amber-soft px-2 py-0.5 text-xs font-bold text-pe-amber tabular-nums">
                {CHRONIC_FOLLOWUPS.length}
              </span>
            </div>

            <ul className="space-y-2">
              {CHRONIC_FOLLOWUPS.map((item) => (
                <li
                  key={item.id}
                  className={cx(
                    "rounded-field border px-2.5 py-2 text-xs",
                    item.urgent
                      ? "border-pe-danger/35 bg-pe-danger-soft/35"
                      : "border-staff-border bg-staff-canvas/60",
                  )}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <strong className="text-pe-ink">{item.name}</strong>
                    {item.urgent && (
                      <AlertTriangle aria-hidden className="size-3.5 shrink-0 text-pe-danger" />
                    )}
                  </div>
                  <p className="font-medium text-pe-body">{item.condition}</p>
                  <p className="mt-0.5 text-pe-muted">{item.note}</p>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={onOpenFollowUps}
              className="btn btn-outline mt-2.5 min-h-9 w-full px-3 py-1 text-xs"
            >
              <CalendarClock aria-hidden className="size-3.5" /> Mở danh sách tái khám &amp; theo dõi
            </button>
          </Card>

          {/* Block 3: Shift Progress & Quick Clinical Tools */}
          <Card className="border-staff-border p-3.5 shadow-none">
            <h3 className="mb-2.5 flex items-center gap-1.5 border-b border-staff-border pb-2 text-sm font-bold text-pe-ink">
              <Stethoscope aria-hidden className="size-4 text-pe-teal" />
              Tiến độ ca khám &amp; Dùng nhanh
            </h3>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                <span>
                  Đã khám: <strong className="text-pe-ink">{shiftCompleted}/{shiftTotal} ca</strong>
                </span>
                <span className="text-pe-muted">TB: 8.5 phút/ca</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-staff-canvas">
                <div className="h-full bg-pe-teal transition-[width]" style={{ width: `${shiftPct}%` }} />
              </div>
            </div>

            <div className="mt-3 space-y-1.5">
              <button
                type="button"
                onClick={onOpenPrescribe}
                className="btn btn-primary min-h-9 w-full justify-start px-3 py-1.5 text-xs"
              >
                <Plus aria-hidden className="size-3.5" /> Tạo đơn thuốc mẫu
              </button>
              <button
                type="button"
                onClick={() => setIcdOpen((v) => !v)}
                aria-expanded={icdOpen}
                className="btn btn-outline min-h-9 w-full justify-start px-3 py-1.5 text-xs"
              >
                <Search aria-hidden className="size-3.5" /> Tra cứu mã ICD-10
              </button>
              <button
                type="button"
                onClick={onOpenPrescribe}
                className="btn btn-outline min-h-9 w-full justify-start px-3 py-1.5 text-xs"
              >
                <Pill aria-hidden className="size-3.5" /> Tra cứu tương tác thuốc
              </button>
            </div>

            {icdOpen && (
              <div className="mt-3 space-y-2 rounded-field border border-staff-border bg-staff-canvas/60 p-2.5">
                <input
                  className="field min-h-8 rounded-lg border-staff-border bg-white py-1 text-xs"
                  placeholder="Tìm mã hoặc tên bệnh (VD: I10, dạ dày)..."
                  value={icdQuery}
                  onChange={(e) => setIcdQuery(e.target.value)}
                />
                <ul className="max-h-40 space-y-1 overflow-y-auto text-xs">
                  {icdMatches.map((item) => (
                    <li
                      key={item.code}
                      className="flex items-start gap-2 rounded bg-white px-2 py-1.5"
                    >
                      <strong className="shrink-0 text-pe-teal tabular-nums">{item.code}</strong>
                      <span className="text-pe-body">{item.label}</span>
                    </li>
                  ))}
                  {!icdMatches.length && (
                    <li className="py-2 text-center text-pe-muted">Không có mã ICD-10 khớp.</li>
                  )}
                </ul>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
