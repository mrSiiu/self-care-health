"use client";

import { useState } from "react";
import { Card, Field, PageHeader } from "@/components/ui";
import { MedicinePicker } from "@/features/medicines/medicine-picker";
import { apiErrorMessage, apiSaveMedicine, type ApiMedicine, type ApiMedicineEdit } from "@/lib/api-client";
import { useStore } from "@/store";

export function AdminCatalog() {
  const { apiToken } = useStore();
  return apiToken ? <Catalog key={apiToken} token={apiToken} /> : null;
}

function Catalog({ token }: { token: string }) {
  const [selected, setSelected] = useState<ApiMedicine | null>(null);
  const [version, setVersion] = useState(0);
  const { notify } = useStore();
  return (
    <>
      <PageHeader title="Quản lý danh mục thuốc" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="font-bold">Tìm thuốc để sửa</h2>
          <MedicinePicker key={version} onSelect={setSelected} />
          <button
            className="btn btn-outline"
            onClick={() => {
              setSelected(null);
              setVersion(version + 1);
            }}
          >
            Thêm thuốc mới
          </button>
        </Card>
        <Card>
          <CatalogForm
            key={`${selected?.id ?? "new"}-${version}`}
            token={token}
            selected={selected}
            onSaved={() => {
              setSelected(null);
              setVersion(version + 1);
              notify("Đã lưu thuốc trong danh mục");
            }}
          />
        </Card>
      </div>
    </>
  );
}

function CatalogForm({
  token,
  selected,
  onSaved,
}: {
  token: string;
  selected: ApiMedicine | null;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<ApiMedicineEdit>(
    selected ?? {
      name: "",
      slug: "",
      registrationNumber: "",
      packageSize: "",
      dosageForm: "",
      price: null,
      prescription: false,
    },
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiSaveMedicine(
        token,
        {
          name: form.name.trim(),
          slug: form.slug.trim(),
          registrationNumber: form.registrationNumber?.trim() || null,
          dosageForm: form.dosageForm?.trim() || null,
          packageSize: form.packageSize?.trim() || null,
          price: form.price,
          prescription: form.prescription,
        },
        selected?.id,
      );
      onSaved();
    } catch (failure) {
      setError(apiErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="grid gap-3" onSubmit={save}>
      <h2 className="font-bold">{selected ? "Sửa thuốc" : "Thêm thuốc"}</h2>
      <Field label="Tên thuốc">
        <input
          className="field"
          value={form.name}
          required
          maxLength={200}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
      </Field>
      <Field label="Tên viết liền trên đường dẫn">
        <input
          className="field"
          value={form.slug}
          required
          maxLength={220}
          onChange={(e) => setForm({ ...form, slug: e.target.value })}
        />
      </Field>
      <Field label="Số đăng ký">
        <input
          className="field"
          value={form.registrationNumber ?? ""}
          onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
        />
      </Field>
      <Field label="Dạng bào chế">
        <input
          className="field"
          value={form.dosageForm ?? ""}
          onChange={(e) => setForm({ ...form, dosageForm: e.target.value })}
        />
      </Field>
      <Field label="Quy cách">
        <input
          className="field"
          value={form.packageSize ?? ""}
          onChange={(e) => setForm({ ...form, packageSize: e.target.value })}
        />
      </Field>
      <Field label="Giá">
        <input
          className="field"
          type="number"
          min="0"
          max="999999999999"
          step="1"
          value={form.price ?? ""}
          onChange={(e) => setForm({ ...form, price: e.target.value === "" ? null : Number(e.target.value) })}
        />
      </Field>
      <label>
        <input
          type="checkbox"
          checked={form.prescription}
          onChange={(e) => setForm({ ...form, prescription: e.target.checked })}
        />{" "}
        Thuốc kê đơn
      </label>
      {error && (
        <p role="alert" className="text-pe-danger">
          {error}
        </p>
      )}
      <button className="btn btn-primary" disabled={busy}>
        Lưu thuốc
      </button>
    </form>
  );
}
