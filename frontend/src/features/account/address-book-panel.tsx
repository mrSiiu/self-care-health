"use client";

import { useCallback, useState } from "react";
import { ResourceStatus } from "@/components/layout/resource-status";
import { Card, Field, PageHeader } from "@/components/ui";
import {
  apiErrorMessage,
  apiListAddresses,
  apiRemoveAddress,
  apiSaveAddress,
  type ApiAddress,
  type ApiAddressDraft,
} from "@/lib/api-client";
import { useApiResource } from "@/lib/use-api-resource";
import { useStore } from "@/store";

export function AddressBookPanel() {
  const { apiToken } = useStore();
  return apiToken ? <Addresses key={apiToken} token={apiToken} /> : null;
}

const blank: ApiAddressDraft = { recipient: "", phone: "", address: "" };

function Addresses({ token }: { token: string }) {
  const load = useCallback(() => apiListAddresses(token), [token]);
  const entries = useApiResource(load);
  const [selected, setSelected] = useState<ApiAddress | null>(null);
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function change(operation: () => Promise<unknown>, message: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await operation();
      setSelected(null);
      setForm(blank);
      entries.reload();
      setNotice(message);
    } catch (failure) {
      setError(apiErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Sổ địa chỉ giao hàng" />
      <Card className="space-y-3">
        <h2 className="font-bold">{selected ? "Sửa địa chỉ" : "Thêm địa chỉ"}</h2>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void change(() => apiSaveAddress(token, form, selected?.id), "Đã lưu địa chỉ");
          }}
        >
          <Field label="Người nhận">
            <input
              className="field"
              required
              maxLength={100}
              value={form.recipient}
              onChange={(e) => setForm({ ...form, recipient: e.target.value })}
            />
          </Field>
          <Field label="Số điện thoại">
            <input
              type="tel"
              className="field"
              required
              maxLength={24}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </Field>
          <Field label="Địa chỉ đầy đủ">
            <textarea
              className="field"
              required
              maxLength={255}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </Field>
          <div className="flex gap-2">
            <button className="btn btn-primary" disabled={busy}>
              Lưu địa chỉ
            </button>
            {selected && (
              <button
                type="button"
                className="btn btn-outline"
                disabled={busy}
                onClick={() => {
                  setSelected(null);
                  setForm(blank);
                }}
              >
                Hủy sửa
              </button>
            )}
          </div>
        </form>
      </Card>
      {error && (
        <p role="alert" className="text-pe-danger">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      <ResourceStatus {...entries} />
      {entries.data?.length === 0 && <p>Chưa có địa chỉ giao hàng.</p>}
      {entries.data?.map((entry) => (
        <Card key={entry.id} className="flex flex-wrap justify-between gap-3">
          <div>
            <strong>
              {entry.recipient} · {entry.phone}
            </strong>
            <p>{entry.address}</p>
          </div>
          <div className="flex gap-2">
            <button
              className="btn btn-outline"
              disabled={busy}
              onClick={() => {
                setSelected(entry);
                setForm({ recipient: entry.recipient, phone: entry.phone, address: entry.address });
              }}
            >
              Sửa
            </button>
            <button
              className="btn btn-outline"
              disabled={busy}
              onClick={() => void change(() => apiRemoveAddress(token, entry.id), "Đã xóa địa chỉ")}
            >
              Xóa
            </button>
          </div>
        </Card>
      ))}
    </div>
  );
}
