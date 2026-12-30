"use client";

import { useState } from "react";
import { Badge, Card } from "@/components/ui";
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  MessageCircle,
  Phone,
  Send,
  Stethoscope,
} from "@/components/ui/icons";
import { cx } from "@/lib/utils";
import { useStore } from "@/store";
import type { DemoQueuePatient } from "./demo-doctor-dashboard";

interface ChatEntry {
  from: "doctor" | "patient";
  text: string;
  at: string;
}

/** Module 3: Tư vấn Khám từ xa (Video Call Room song song EMR — Dữ liệu minh họa) */
export function DemoTelehealthRoom({
  patient,
  onOpenConsultation,
}: {
  patient: DemoQueuePatient | null;
  onOpenConsultation: () => void;
}) {
  const { notify } = useStore();
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [inCall, setInCall] = useState(true);
  const [emrNote, setEmrNote] = useState(
    patient?.symptomSummary ??
      "Ho khan không đờm từ thứ Tư, rát họng nhẹ khi nói nhiều, chưa dùng kháng sinh.",
  );
  const [draftMsg, setDraftMsg] = useState("");
  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      from: "patient",
      text:
        patient?.symptomSummary ??
        "Chào bác sĩ, em bị ho khan 5 ngày nay và hơi rát họng về chiều ạ.",
      at: "09:28",
    },
    {
      from: "doctor",
      text: "Chào bạn, bạn đã đo nhiệt độ hoặc thử test cúm tại nhà chưa?",
      at: "09:29",
    },
  ]);

  const activeName = patient?.name ?? "Lê Hoàng Nam";
  const activeMeta = patient
    ? `${patient.age} tuổi · ${patient.gender} · ${patient.time}`
    : "31 tuổi · Nam · 09:30";
  const activeVitals = patient?.vitals ?? "Nhiệt độ tự đo: 37.8°C • SpO2: 98%";

  function sendChat(e: React.FormEvent) {
    e.preventDefault();
    const text = draftMsg.trim();
    if (!text) return;
    setMessages((prev) => [
      ...prev,
      {
        from: "doctor",
        text,
        at: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
    setDraftMsg("");
  }

  return (
    <div className="grid items-start gap-3 xl:grid-cols-[58fr_42fr]">
      {/* Left: Video Call Stage + Chat */}
      <div className="space-y-3">
        <div className="overflow-hidden rounded-card border border-staff-border bg-pe-teal-deep text-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span
                aria-hidden
                className={cx("size-2.5 rounded-full", inCall ? "bg-pe-success-soft" : "bg-pe-muted")}
              />
              <strong className="text-sm font-bold">{activeName}</strong>
              <span className="text-xs text-white/75 tabular-nums">({activeMeta})</span>
            </div>
            <Badge tone="amber">Phòng khám ảo · Dữ liệu minh họa</Badge>
          </div>

          <div className="flex min-h-[260px] flex-col items-center justify-center gap-2 px-6 py-10 text-center">
            <span className="grid size-20 place-items-center rounded-full border border-white/25 bg-white/10">
              <Camera aria-hidden className="size-8 text-white/85" />
            </span>
            <p className="mt-2 text-base font-bold">
              {inCall ? `Đang mô phỏng cuộc gọi với ${activeName}` : "Đã kết thúc cuộc gọi mô phỏng"}
            </p>
            <p className="max-w-md text-xs text-white/75">
              Giao diện phòng tư vấn trực tuyến minh họa. Kết nối WebRTC thực tế sẽ bật khi tích hợp
              hạ tầng gọi video backend.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 border-t border-white/15 bg-black/20 px-4 py-3">
            <button
              type="button"
              aria-pressed={micOn}
              onClick={() => setMicOn((v) => !v)}
              className={cx(
                "btn min-h-9 px-3.5 py-1.5 text-xs",
                micOn ? "bg-white/15 text-white hover:bg-white/25" : "bg-pe-danger text-white",
              )}
            >
              {micOn ? "Micro: Bật" : "Micro: Tắt"}
            </button>
            <button
              type="button"
              aria-pressed={camOn}
              onClick={() => setCamOn((v) => !v)}
              className={cx(
                "btn min-h-9 px-3.5 py-1.5 text-xs",
                camOn ? "bg-white/15 text-white hover:bg-white/25" : "bg-pe-danger text-white",
              )}
            >
              {camOn ? "Camera: Bật" : "Camera: Tắt"}
            </button>
            <button
              type="button"
              onClick={() => {
                setInCall((v) => !v);
                notify(
                  inCall
                    ? "Đã ngắt cuộc gọi mô phỏng (dữ liệu minh họa)."
                    : "Đã kết nối lại mô phỏng (dữ liệu minh họa).",
                );
              }}
              className={cx(
                "btn min-h-9 px-4 py-1.5 text-xs",
                inCall
                  ? "bg-pe-danger text-white hover:bg-pe-danger/90"
                  : "btn-approve",
              )}
            >
              <Phone aria-hidden className="size-3.5" />
              {inCall ? "Kết thúc cuộc gọi" : "Kết nối lại"}
            </button>
          </div>
        </div>

        {/* Live chat thread */}
        <Card className="border-staff-border p-3.5 shadow-none">
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-pe-ink">
            <MessageCircle aria-hidden className="size-4 text-pe-teal" />
            Trao đổi trong phiên
          </h3>
          <div className="max-h-52 space-y-2 overflow-y-auto rounded-field border border-staff-border bg-staff-canvas/60 p-3">
            {messages.map((m, i) => (
              <div
                key={i}
                className={cx(
                  "rounded-field border p-2 text-xs",
                  m.from === "doctor"
                    ? "ml-6 border-pe-teal/30 bg-pe-teal-soft/60 text-pe-ink"
                    : "mr-6 border-staff-border bg-white text-pe-ink",
                )}
              >
                <div className="mb-0.5 flex items-center justify-between gap-2 text-pe-muted">
                  <strong className="text-pe-ink">{m.from === "doctor" ? "Bác sĩ" : activeName}</strong>
                  <span className="tabular-nums">{m.at}</span>
                </div>
                <p>{m.text}</p>
              </div>
            ))}
          </div>
          <form onSubmit={sendChat} className="mt-2.5 flex gap-2">
            <input
              className="field min-h-9 flex-1 py-1.5 text-xs"
              placeholder="Gửi tin nhắn nhanh cho bệnh nhân..."
              value={draftMsg}
              onChange={(e) => setDraftMsg(e.target.value)}
            />
            <button
              type="submit"
              disabled={!draftMsg.trim()}
              className="btn btn-primary min-h-9 px-3.5 py-1.5 text-xs"
            >
              <Send aria-hidden className="size-3.5" /> Gửi
            </button>
          </form>
        </Card>
      </div>

      {/* Right: Parallel EMR note panel */}
      <Card className="border-staff-border p-4 shadow-none">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-staff-border pb-2.5">
          <div>
            <p className="text-xs font-semibold tracking-wide text-pe-muted uppercase">
              Bệnh án song song (EMR)
            </p>
            <h2 className="text-base font-bold text-pe-ink">{activeName}</h2>
          </div>
          <Badge tone="teal">Telehealth</Badge>
        </div>

        <div className="space-y-3">
          <div className="rounded-field border border-staff-border bg-staff-canvas/60 p-3 text-xs">
            <p className="font-semibold text-pe-ink">Sinh hiệu tự đo / ghi nhận</p>
            <p className="mt-1 text-pe-body tabular-nums">{activeVitals}</p>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-pe-ink">
              Ghi chép khám &amp; hỏi bệnh sử
            </span>
            <textarea
              rows={7}
              className="field min-h-24 text-sm"
              value={emrNote}
              onChange={(e) => setEmrNote(e.target.value)}
              placeholder="Ghi triệu chứng, diễn biến, hướng xử trí..."
            />
          </label>

          <div className="flex flex-wrap gap-2 border-t border-staff-border pt-3">
            <button
              type="button"
              onClick={() => notify("Đã lưu ghi chép EMR nháp (dữ liệu minh họa).")}
              className="btn btn-outline min-h-9 px-3.5 py-1.5 text-xs"
            >
              Lưu ghi chép
            </button>
            <button
              type="button"
              onClick={onOpenConsultation}
              className="btn btn-primary min-h-9 flex-1 px-3.5 py-1.5 text-xs"
            >
              <ClipboardCheck aria-hidden className="size-4" /> Mở Khám &amp; Kê đơn 3 cột
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}

/** Module 7 header: Thống kê Chuyên môn & Đánh giá (Dữ liệu minh họa) */
export function DemoAnalyticsOverview({ pendingFeedback }: { pendingFeedback: number }) {
  const { reminders } = useStore();
  const takenCount = reminders.filter((r) => r.today === "taken").length;
  const skippedCount = reminders.filter((r) => r.today === "skipped").length;
  const pendingCount = reminders.filter((r) => r.today === "pending").length;
  const totalRem = reminders.length;
  const takenPct = totalRem > 0 ? Math.round((takenCount / totalRem) * 100) : 0;
  const skippedPct = totalRem > 0 ? Math.round((skippedCount / totalRem) * 100) : 0;
  const pendingPct = totalRem > 0 ? Math.max(0, 100 - takenPct - skippedPct) : 0;

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-card border border-staff-border bg-staff-surface p-3.5">
          <div className="flex items-center justify-between text-xs font-semibold text-pe-muted">
            <span>Ca khám trong tháng</span>
            <Stethoscope aria-hidden className="size-4 text-pe-teal" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-pe-ink tabular-nums">124 ca</p>
          <p className="mt-0.5 text-xs text-pe-muted">Dữ liệu minh họa</p>
        </div>

        <div className="rounded-card border border-staff-border bg-staff-surface p-3.5">
          <div className="flex items-center justify-between text-xs font-semibold text-pe-muted">
            <span>Tuân thủ tái khám</span>
            <CheckCircle2 aria-hidden className="size-4 text-pe-success" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-pe-success tabular-nums">86%</p>
          <p className="mt-0.5 text-xs text-pe-muted">Dữ liệu minh họa</p>
        </div>

        <div className="rounded-card border border-staff-border bg-staff-surface p-3.5">
          <div className="flex items-center justify-between text-xs font-semibold text-pe-muted">
            <span>Thời gian khám TB</span>
            <Clock aria-hidden className="size-4 text-pe-amber" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-pe-ink tabular-nums">8.5 phút</p>
          <p className="mt-0.5 text-xs text-pe-muted">Dữ liệu minh họa</p>
        </div>

        <div className="rounded-card border border-staff-border bg-staff-surface p-3.5">
          <div className="flex items-center justify-between text-xs font-semibold text-pe-muted">
            <span>Phản ánh chờ trả lời</span>
            <MessageCircle aria-hidden className="size-4 text-pe-danger" />
          </div>
          <p className="mt-1.5 text-2xl font-bold text-pe-danger tabular-nums">{pendingFeedback}</p>
          <p className="mt-0.5 text-xs text-pe-muted">Cần phản hồi sớm</p>
        </div>
      </div>

      {totalRem > 0 && (
        <Card className="border-staff-border p-3.5 shadow-none">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-pe-ink">
              Tỷ lệ tuân thủ lịch uống thuốc (Dữ liệu minh họa)
            </h3>
            <span className="text-xs text-pe-muted tabular-nums">Tổng: {totalRem} liều</span>
          </div>
          <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-staff-canvas">
            {takenPct > 0 && (
              <div className="h-full bg-staff-approve" style={{ width: `${takenPct}%` }} />
            )}
            {skippedPct > 0 && (
              <div className="h-full bg-pe-danger" style={{ width: `${skippedPct}%` }} />
            )}
            {pendingPct > 0 && (
              <div className="h-full bg-pe-amber-accent" style={{ width: `${pendingPct}%` }} />
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-4 text-xs text-pe-body tabular-nums">
            <span>Đã uống: {takenCount} ({takenPct}%)</span>
            <span>Bỏ lỡ: {skippedCount} ({skippedPct}%)</span>
            <span>Đang chờ: {pendingCount} ({pendingPct}%)</span>
          </div>
        </Card>
      )}
    </div>
  );
}
