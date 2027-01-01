"use client";

import { useCallback, useState } from "react";
import { ResourceStatus } from "@/components/layout/resource-status";
import { Card, Empty, Field, PageHeader } from "@/components/ui";
import { useCabinet } from "@/features/cabinet/cabinet";
import { MedicinePicker } from "@/features/medicines/medicine-picker";
import {
  apiErrorMessage,
  apiGetMedicine,
  apiListAllergies,
  apiRemoveAllergy,
  apiSetAllergy,
} from "@/lib/api-client";
import { useApiResource } from "@/lib/use-api-resource";
import { useStore } from "@/store";
import { emergencyInfo } from "./emergency-info";

export function EmergencyCard() {
  const { profile, apiToken } = useStore();
  const cabinet = useCabinet();
  const load = useCallback(() => apiListAllergies(apiToken!), [apiToken]);
  const allergies = useApiResource(apiToken ? load : null);
  const [medicineSlug, setMedicineSlug] = useState("");
  const loadMedicine = useCallback(() => apiGetMedicine(medicineSlug), [medicineSlug]);
  const medicine = useApiResource(medicineSlug ? loadMedicine : null);
  const [ingredient, setIngredient] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const names = [
    ...new Set(cabinet.data?.items.filter((item) => item.status === "DANG_DUNG").map((item) => item.name)),
  ];
  const loaded =
    profile.data &&
    allergies.data &&
    cabinet.data &&
    !profile.loading &&
    !allergies.loading &&
    !cabinet.loading;
  const info = emergencyInfo({
    allergies: allergies.data?.map((item) => item.ingredient) ?? [],
    allergyNote: profile.data?.allergyNote,
    conditions: profile.data?.conditions,
    medicines: names,
  });
  async function change(id: string, remove = false) {
    if (!apiToken) return;
    setBusy(true);
    setError("");
    try {
      if (remove) await apiRemoveAllergy(apiToken, id);
      else {
        await apiSetAllergy(apiToken, id.trim(), note);
        setIngredient("");
        setNote("");
      }
      allergies.reload();
    } catch (failure) {
      setError(apiErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-4">
      <div className="no-print">
        <PageHeader title="Thẻ sức khỏe khẩn cấp">
          <button className="btn btn-primary" disabled={!loaded || !info.declared} onClick={() => window.print()}>
            In thẻ
          </button>
        </PageHeader>
      </div>
      <ResourceStatus {...profile} />
      <ResourceStatus {...allergies} />
      <ResourceStatus {...cabinet} />
      {loaded && !info.declared && (
        <Empty title="Chưa có thông tin sức khỏe của bạn">
          <p>Khai dị ứng ở bên dưới, hoặc ghi bệnh nền trong Thông tin cá nhân, rồi quay lại để in thẻ.</p>
        </Empty>
      )}
      {loaded && info.declared && (
        <Card className="space-y-3">
          <h2 className="text-xl font-bold">{profile.data?.name}</h2>
          <p>
            Dị ứng thuốc: <strong>{info.allergies}</strong>
          </p>
          <p className="whitespace-pre-wrap">Bệnh nền: {info.conditions}</p>
          <p>Thuốc đang dùng: {info.medicines}</p>
        </Card>
      )}
      <Card className="no-print space-y-3">
        <h2 className="font-bold">Dị ứng theo hoạt chất</h2>
        <ul>
          {allergies.data?.map((item) => (
            <li key={item.ingredientId} className="flex items-center justify-between gap-3 py-1">
              {item.ingredient}
              {item.note ? ` · ${item.note}` : ""}
              <button
                className="btn btn-outline"
                disabled={busy}
                onClick={() => void change(item.ingredientId, true)}
              >
                Bỏ dị ứng
              </button>
            </li>
          ))}
        </ul>
        <MedicinePicker
          onSelect={(item) => {
            setMedicineSlug(item.slug);
            setIngredient("");
          }}
        />
        <ResourceStatus {...medicine} />
        {medicine.data?.ingredients.length === 0 && <p>Thuốc này chưa có hoạt chất trong danh mục.</p>}
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            void change(ingredient);
          }}
        >
          <Field label="Hoạt chất">
            <select
              aria-label="Hoạt chất"
              className="field"
              value={ingredient}
              required
              onChange={(e) => setIngredient(e.target.value)}
            >
              <option value="">Chọn hoạt chất từ thuốc đã tra</option>
              {medicine.data?.ingredients.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Ghi chú">
            <input className="field" value={note} maxLength={255} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <button className="btn btn-primary" disabled={busy || !ingredient}>
            Lưu dị ứng
          </button>
        </form>
        {error && (
          <p role="alert" className="text-pe-danger">
            {error}
          </p>
        )}
      </Card>
    </div>
  );
}
