import { Field } from "@/components/ui";
import type { ApiPrescriptionDraft, ApiPrescriptionLine } from "@/lib/api-client";
import { newId } from "@/lib/id";

export interface DraftRow {
  key: string;
  id?: string;
  name: string;
  quantity: string;
  usage: string;
  dosePerTime: string;
  timesPerDay: string;
  days: string;
  needsReview: boolean;
  acknowledged: boolean;
}

export function emptyDraftRow(): DraftRow {
  return {
    key: newId("row"),
    name: "",
    quantity: "",
    usage: "",
    dosePerTime: "",
    timesPerDay: "",
    days: "",
    needsReview: false,
    acknowledged: false,
  };
}

export function rowsFromPrescription(lines: ApiPrescriptionLine[]): DraftRow[] {
  if (!lines.length) return [emptyDraftRow()];
  return lines.map((line) => ({
    key: line.id,
    id: line.id,
    name: line.name ?? "",
    quantity: line.requestedQuantity == null ? "" : String(line.requestedQuantity),
    usage: line.usage ?? "",
    dosePerTime: line.dosePerTime ?? "",
    timesPerDay: line.timesPerDay == null ? "" : String(line.timesPerDay),
    days: line.days == null ? "" : String(line.days),
    needsReview: line.needsReview === true,
    acknowledged: false,
  }));
}

export function draftItems(rows: DraftRow[]): ApiPrescriptionDraft["items"] {
  const entered = rows.filter(
    (row) =>
      row.id ||
      row.name.trim() ||
      row.quantity ||
      row.usage.trim() ||
      row.dosePerTime.trim() ||
      row.timesPerDay ||
      row.days,
  );
  if (
    !entered.length ||
    entered.some(
      (row) => !row.name.trim() || !Number.isSafeInteger(Number(row.quantity)) || Number(row.quantity) < 1,
    )
  ) {
    throw new Error("Nhập tên và số lượng nguyên dương cho từng dòng thuốc.");
  }
  if (entered.some((row) => !within(row.timesPerDay, 24) || !within(row.days, 365))) {
    throw new Error("Số lần mỗi ngày từ 1 đến 24 và số ngày từ 1 đến 365.");
  }
  return entered.map((row) => ({
    id: row.id,
    name: row.name.trim(),
    quantity: Number(row.quantity),
    usage: row.usage.trim(),
    dosePerTime: row.dosePerTime.trim() || null,
    timesPerDay: row.timesPerDay ? Number(row.timesPerDay) : null,
    days: row.days ? Number(row.days) : null,
  }));
}

function within(value: string, max: number) {
  const number = Number(value);
  return !value || (Number.isInteger(number) && number >= 1 && number <= max);
}

export function DraftDoseFields({
  row,
  change,
}: {
  row: DraftRow;
  change: (fields: Partial<DraftRow>) => void;
}) {
  return (
    <>
      <div className="grid gap-2 sm:col-span-full sm:grid-cols-3">
        <Field label="Liều mỗi lần trên đơn">
          <input
            className="field"
            maxLength={60}
            value={row.dosePerTime}
            onChange={(e) => change({ dosePerTime: e.target.value })}
          />
        </Field>
        <Field label="Số lần mỗi ngày">
          <input
            className="field"
            min={1}
            max={24}
            type="number"
            value={row.timesPerDay}
            onChange={(e) => change({ timesPerDay: e.target.value })}
          />
        </Field>
        <Field label="Số ngày">
          <input
            className="field"
            min={1}
            max={365}
            type="number"
            value={row.days}
            onChange={(e) => change({ days: e.target.value })}
          />
        </Field>
      </div>
      {row.needsReview && (
        <label className="flex items-center gap-2 text-sm font-semibold text-pe-amber sm:col-span-full">
          <input
            type="checkbox"
            checked={row.acknowledged}
            onChange={(e) => change({ acknowledged: e.target.checked })}
          />
          Tôi đã đối chiếu dòng đọc từ ảnh với đơn gốc
        </label>
      )}
    </>
  );
}
