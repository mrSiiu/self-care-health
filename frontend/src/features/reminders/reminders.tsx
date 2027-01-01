"use client";

import { useCallback, useState } from "react";
import { ResourceStatus } from "@/components/layout/resource-status";
import { Card, Field, PageHeader } from "@/components/ui";
import {
  apiCreateSchedule,
  apiErrorMessage,
  apiListDoses,
  apiTakeDose,
  type ApiPrescriptionView,
} from "@/lib/api-client";
import { useApiResource } from "@/lib/use-api-resource";
import { addDays } from "@/lib/utils";
import { useStore } from "@/store";
import { TimezoneTool } from "./timezone-tool";

export function Reminders() {
  const { profile, apiToken } = useStore();
  if (!apiToken || !profile.data) return <ResourceStatus {...profile} />;
  return <DoseList key={apiToken} token={apiToken} zone={profile.data.zone} />;
}

/** "Asia/Ho_Chi_Minh" thành "Giờ Đông Dương". */
const zoneName = (zone: string) =>
  new Intl.DateTimeFormat("vi-VN", { timeZone: zone, timeZoneName: "long" })
    .formatToParts(new Date())
    .find((part) => part.type === "timeZoneName")?.value ?? zone;

function DoseList({ token, zone }: { token: string; zone: string }) {
  const [from, setFrom] = useState(() => new Date().toLocaleDateString("sv-SE", { timeZone: zone }));
  const [to, setTo] = useState(() => addDays(from, 6));
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const load = useCallback(() => apiListDoses(token, from, to), [token, from, to]);
  const valid = Boolean(from && to && to >= from && to <= addDays(from, 92));
  const doses = useApiResource(valid ? load : null);
  async function take(id: string) {
    setBusy(id);
    setError("");
    try {
      await apiTakeDose(token, id);
      doses.reload();
    } catch (failure) {
      setError(apiErrorMessage(failure));
    } finally {
      setBusy("");
    }
  }
  return (
    <>
      <PageHeader title="Lịch nhắc uống thuốc" desc={`Lịch theo ngày đã lưu. Hiển thị theo ${zoneName(zone)}.`} />
      <Card className="grid gap-3 sm:grid-cols-2">
        <Field label="Từ ngày">
          <input className="field" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label="Đến ngày">
          <input className="field" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </Field>
      </Card>
      {!valid && <p role="alert">Chọn khoảng thời gian từ 1 đến 93 ngày.</p>}
      <ResourceStatus {...doses} />
      {error && (
        <p role="alert" className="text-pe-danger">
          {error}
        </p>
      )}
      {doses.data?.length === 0 && (
        <p>Chưa có liều trong khoảng này. Bạn có thể tạo lịch từ đơn đã xác nhận trong ví đơn thuốc.</p>
      )}
      <div className="my-4 grid gap-3">
        {doses.data?.map((dose) => (
          <Card key={dose.id} className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <strong>{dose.medicine}</strong>
              {dose.dosePerTime && <p>{dose.dosePerTime}</p>}
              {dose.usage && <p>{dose.usage}</p>}
              <p>{new Date(dose.dueAt).toLocaleString("vi-VN", { timeZone: zone })}</p>
            </div>
            {dose.takenAt ? (
              <span>Đã uống</span>
            ) : (
              <button className="btn btn-outline" disabled={!!busy} onClick={() => void take(dose.id)}>
                Đánh dấu đã uống
              </button>
            )}
          </Card>
        ))}
      </div>
      <TimezoneTool />
    </>
  );
}

export function ScheduleForm({ token, prescription }: { token: string; prescription: ApiPrescriptionView }) {
  const [lineId, setLine] = useState("");
  const [start, setStart] = useState("");
  const [days, setDays] = useState("1");
  const [times, setTimes] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null);
  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      await apiCreateSchedule(token, prescription.id, {
        lineId,
        start,
        days: Number(days),
        times: times.split(",").map((time) => time.trim()),
      });
      setFeedback({ text: "Đã tạo lịch uống thuốc.", error: false });
    } catch (failure) {
      setFeedback({ text: apiErrorMessage(failure), error: true });
    } finally {
      setBusy(false);
    }
  }
  if (!prescription.items.length) return null;
  return (
    <form onSubmit={save} className="space-y-3 rounded-card border border-pe-border p-4">
      <h3 className="font-bold">Tạo lịch uống</h3>
      <Field label="Dòng thuốc">
        <select className="field" required value={lineId} onChange={(e) => setLine(e.target.value)}>
          <option value="">Chọn thuốc</option>
          {prescription.items.map((line) => (
            <option key={line.id} value={line.id}>
              {line.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Ngày bắt đầu">
        <input
          type="date"
          required
          className="field"
          value={start}
          onChange={(e) => setStart(e.target.value)}
        />
      </Field>
      <Field label="Số ngày">
        <input
          type="number"
          required
          min="1"
          max="90"
          className="field"
          value={days}
          onChange={(e) => setDays(e.target.value)}
        />
      </Field>
      <Field label="Giờ uống theo đơn, cách nhau bằng dấu phẩy (HH:mm)">
        <input
          required
          maxLength={42}
          className="field"
          value={times}
          onChange={(e) => setTimes(e.target.value)}
        />
      </Field>
      {feedback && <p role={feedback.error ? "alert" : "status"}>{feedback.text}</p>}
      <button className="btn btn-primary" disabled={busy}>
        Tạo lịch
      </button>
    </form>
  );
}
