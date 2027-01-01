import { Field } from "@/components/ui";
import { rowErrors, type DraftRow } from "./prescription-lines";

/** Ba ô liều ghi trên đơn, dùng chung cho màn gửi đơn và ví đơn. */
export function DraftDoseFields({
  row,
  change,
}: {
  row: DraftRow;
  change: (fields: Partial<DraftRow>) => void;
}) {
  const errors = rowErrors(row);
  return (
    <div className="grid gap-2 sm:col-span-full sm:grid-cols-3">
      <Field label="Liều mỗi lần trên đơn">
        <input
          className="field"
          maxLength={60}
          value={row.dosePerTime}
          onChange={(e) => change({ dosePerTime: e.target.value })}
        />
      </Field>
      <Field label="Số lần mỗi ngày" hint={errors.timesPerDay}>
        <input
          className="field"
          min={1}
          max={24}
          type="number"
          value={row.timesPerDay}
          onChange={(e) => change({ timesPerDay: e.target.value })}
        />
      </Field>
      <Field label="Số ngày" hint={errors.days}>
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
  );
}
