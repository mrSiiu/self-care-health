"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { ResourceStatus } from "@/components/layout/resource-status";
import { Card, Field, PageHeader } from "@/components/ui";
import {
  apiAddAppointment,
  apiErrorMessage,
  apiListAppointments,
  apiRemoveAppointment,
} from "@/lib/api-client";
import { useApiResource } from "@/lib/use-api-resource";
import { useStore } from "@/store";
import { useCabinet } from "./cabinet";

export function Refill() {
  const { apiToken, profile } = useStore();
  return apiToken ? <RefillContent key={apiToken} token={apiToken} zone={profile.data?.zone} /> : null;
}

function RefillContent({ token, zone }: { token: string; zone?: string }) {
  const cabinet = useCabinet();
  const load = useCallback(() => apiListAppointments(token), [token]);
  const appointments = useApiResource(load);
  const [form, setForm] = useState({ place: "", note: "", date: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: zone });
  const items = cabinet.data?.items
    .filter((item) => item.status !== "DU_TRU")
    .sort((left, right) => left.remaining - right.remaining);
  async function change(operation: () => Promise<unknown>, reset = false) {
    setBusy(true);
    setError("");
    try {
      await operation();
      if (reset) setForm({ place: "", note: "", date: "" });
      appointments.reload();
    } catch (failure) {
      setError(apiErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeader title="Số lượng còn lại và tái khám" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="font-bold">Thuốc đang dùng hoặc đã hết</h2>
          <ResourceStatus {...cabinet} />
          {items?.length === 0 && <p>Chưa có mục phù hợp trong tủ thuốc.</p>}
          <ul className="divide-y divide-pe-border">
            {items?.map((item) => (
              <li key={item.id} className="py-2">
                {item.name} · Còn {item.remaining}
                {item.expiresOn && item.expiresOn < today && " · Đã quá hạn"}
              </li>
            ))}
          </ul>
          <Link className="link" href="/cabinet">
            Cập nhật tủ thuốc
          </Link>
        </Card>
        <Card className="space-y-3">
          <h2 className="font-bold">Lịch tái khám cá nhân</h2>
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              void change(() => apiAddAppointment(token, form), true);
            }}
          >
            <Field label="Nơi khám">
              <input
                className="field"
                required
                maxLength={150}
                value={form.place}
                onChange={(e) => setForm({ ...form, place: e.target.value })}
              />
            </Field>
            <Field label="Ngày khám">
              <input
                type="date"
                className="field"
                required
                min={today}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </Field>
            <Field label="Ghi chú">
              <input
                className="field"
                maxLength={255}
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
              />
            </Field>
            <button className="btn btn-primary" disabled={busy}>
              Lưu lịch tái khám
            </button>
          </form>
          {error && (
            <p role="alert" className="text-pe-danger">
              {error}
            </p>
          )}
          <ResourceStatus {...appointments} />
          {appointments.data?.length === 0 && <p>Chưa có lịch tái khám.</p>}
          <ul className="divide-y divide-pe-border">
            {appointments.data?.map((item) => (
              <li key={item.id} className="flex flex-wrap justify-between gap-2 py-2">
                <div>
                  <strong>
                    {item.place} · {item.date}
                  </strong>
                  <p>{item.note}</p>
                </div>
                <button
                  className="btn btn-outline"
                  disabled={busy}
                  onClick={() => void change(() => apiRemoveAppointment(token, item.id))}
                >
                  Xóa lịch
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
