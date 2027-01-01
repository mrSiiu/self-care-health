"use client";

import { useCallback, useState } from "react";
import { ResourceStatus } from "@/components/layout/resource-status";
import { Card, Field, PageHeader } from "@/components/ui";
import { MedicinePicker } from "@/features/medicines/medicine-picker";
import {
  apiAddCabinetEntry,
  apiEditCabinetEntry,
  apiErrorMessage,
  apiGetCabinet,
  apiRemoveCabinetEntry,
  type ApiCabinetEdit,
  type ApiCabinetEntry,
  type ApiMedicine,
} from "@/lib/api-client";
import { useApiResource } from "@/lib/use-api-resource";
import { useStore } from "@/store";

export function useCabinet() {
  const { apiToken } = useStore();
  const load = useCallback(() => apiGetCabinet(apiToken!), [apiToken]);
  return useApiResource(apiToken ? load : null);
}

const statuses = {
  DANG_DUNG: "Đang dùng",
  DU_TRU: "Dự trữ",
  DA_HET: "Đã hết",
};

export function Cabinet() {
  const { apiToken } = useStore();
  return apiToken ? <CabinetContent key={apiToken} token={apiToken} /> : null;
}

function CabinetContent({ token }: { token: string }) {
  const cabinet = useCabinet();
  const [medicine, select] = useState<ApiMedicine | null>(null);
  const [editing, setEditing] = useState<ApiCabinetEntry | null>(null);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState(false);

  async function remove(id: string) {
    setRemoving(true);
    setError("");
    try {
      await apiRemoveCabinetEntry(token, id);
      cabinet.reload();
    } catch (failure) {
      setError(apiErrorMessage(failure));
    } finally {
      setRemoving(false);
    }
  }

  return (
    <>
      <PageHeader title="Tủ thuốc" />
      <Card className="space-y-3">
        <h2 className="font-bold">{editing ? "Sửa mục tủ thuốc" : "Thêm thuốc"}</h2>
        {!editing && <MedicinePicker onSelect={select} />}
        {(editing || medicine) && (
          <CabinetForm
            key={editing?.id ?? medicine?.id}
            token={token}
            editing={editing}
            medicine={medicine}
            onClose={() => {
              setEditing(null);
              select(null);
            }}
            onSave={() => {
              setEditing(null);
              select(null);
              cabinet.reload();
            }}
          />
        )}
      </Card>
      <ResourceStatus {...cabinet} />
      {error && (
        <p role="alert" className="text-pe-danger">
          {error}
        </p>
      )}
      {cabinet.data?.overlaps.map((overlap) => (
        <p key={overlap.ingredientId} className="mt-3 text-pe-amber">
          {overlap.ingredient} xuất hiện trong {overlap.medicines} thuốc đang dùng.
        </p>
      ))}
      {cabinet.data?.items.length === 0 && <p>Chưa có thuốc trong tủ.</p>}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {cabinet.data?.items.map((item) => (
          <Card key={item.id}>
            <h3 className="font-bold">{item.name}</h3>
            <p>
              {statuses[item.status]} · Còn {item.remaining}
            </p>
            {item.expiresOn && <p>Hạn dùng {item.expiresOn}</p>}
            <div className="mt-2 flex gap-2">
              <button className="btn btn-outline" disabled={removing} onClick={() => setEditing(item)}>
                Sửa
              </button>
              <button
                className="btn btn-outline"
                disabled={removing || editing?.id === item.id}
                onClick={() => void remove(item.id)}
              >
                Xóa
              </button>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}

function CabinetForm({
  token,
  editing,
  medicine,
  onSave,
  onClose,
}: {
  token: string;
  editing: ApiCabinetEntry | null;
  medicine: ApiMedicine | null;
  onSave: () => void;
  onClose: () => void;
}) {
  const [remaining, setRemaining] = useState(editing ? String(editing.remaining) : "");
  const [expiresOn, setExpiry] = useState(editing?.expiresOn ?? "");
  const [status, setStatus] = useState<ApiCabinetEdit["status"]>(editing?.status ?? "DANG_DUNG");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const body = { remaining: Number(remaining), expiresOn: expiresOn || null, status };
    try {
      if (editing) await apiEditCabinetEntry(token, editing.id, body);
      else if (medicine) await apiAddCabinetEntry(token, { ...body, medicineId: medicine.id });
      onSave();
    } catch (failure) {
      setError(apiErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="space-y-3" onSubmit={save}>
      <p className="font-semibold">{editing?.name ?? medicine?.name}</p>
      <Field label="Số lượng còn lại">
        <input
          type="number"
          required
          min="0"
          max="999999.99"
          step=".01"
          className="field"
          value={remaining}
          onChange={(e) => setRemaining(e.target.value)}
        />
      </Field>
      <Field label="Hạn dùng">
        <input type="date" className="field" value={expiresOn} onChange={(e) => setExpiry(e.target.value)} />
      </Field>
      <Field label="Trạng thái">
        <select
          className="field"
          value={status}
          onChange={(e) => setStatus(e.target.value as ApiCabinetEdit["status"])}
        >
          {Object.entries(statuses).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      {error && (
        <p role="alert" className="text-pe-danger">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button className="btn btn-primary" disabled={busy}>
          Lưu
        </button>
        <button type="button" className="btn btn-outline" disabled={busy} onClick={onClose}>
          Hủy
        </button>
      </div>
    </form>
  );
}
