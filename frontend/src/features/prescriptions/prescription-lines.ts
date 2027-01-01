import type {
  ApiPrescriptionDecision,
  ApiPrescriptionDraft,
  ApiPrescriptionLine,
  ApiPrescriptionView,
} from "@/lib/api-client";
import { newId } from "@/lib/id";

export interface DosageFields {
  usage: string;
  dosePerTime: string;
  timesPerDay: string;
  days: string;
}

/** Một dòng thuốc trong form của khách. Ô chưa có giá trị là chuỗi trống. */
export interface DraftRow extends DosageFields {
  key: string;
  /** Mã dòng do backend cấp. Gửi lại khi lưu để giữ độ tin cậy của AI. */
  id: string | null;
  name: string;
  quantity: string;
  readByAi: boolean;
  needsReview: boolean;
}

export type RowErrors = Partial<Record<"name" | "quantity" | "timesPerDay" | "days", string>>;

const text = (value: string | number | null | undefined) => (value == null ? "" : String(value));

const dosageOf = (line: ApiPrescriptionLine): DosageFields => ({
  usage: text(line.usage),
  dosePerTime: text(line.dosePerTime),
  timesPerDay: text(line.timesPerDay),
  days: text(line.days),
});

export const emptyRow = (): DraftRow => ({
  key: newId("row"),
  id: null,
  name: "",
  quantity: "",
  usage: "",
  dosePerTime: "",
  timesPerDay: "",
  days: "",
  readByAi: false,
  needsReview: false,
});

/** Trường null để trống, không tự điền giá trị thay cho AI. */
export const rowFromLine = (line: ApiPrescriptionLine): DraftRow => ({
  key: line.id,
  id: line.id,
  name: text(line.name),
  quantity: text(line.requestedQuantity),
  ...dosageOf(line),
  readByAi: line.confidence != null,
  needsReview: line.needsReview === true,
});

/** Dòng nhập tay chưa gõ gì thì bỏ qua. Dòng đã có mã phải được sửa hoặc xóa rõ ràng. */
export const isBlankRow = (row: DraftRow) =>
  row.id === null &&
  ![row.name, row.quantity, row.usage, row.dosePerTime, row.timesPerDay, row.days].some((v) => v.trim());

const isIntegerIn = (value: string, min: number, max: number) => {
  const n = Number(value);
  return value.trim() !== "" && Number.isInteger(n) && n >= min && n <= max;
};

export function dosageErrors(fields: Pick<DosageFields, "timesPerDay" | "days">): RowErrors {
  const errors: RowErrors = {};
  if (fields.timesPerDay.trim() && !isIntegerIn(fields.timesPerDay, 1, 24)) {
    errors.timesPerDay = "Nhập số từ 1 đến 24.";
  }
  if (fields.days.trim() && !isIntegerIn(fields.days, 1, 365)) {
    errors.days = "Nhập số từ 1 đến 365.";
  }
  return errors;
}

export function rowErrors(row: DraftRow): RowErrors {
  const errors = dosageErrors(row);
  if (!row.name.trim()) errors.name = "Nhập tên thuốc trên đơn.";
  if (!isIntegerIn(row.quantity, 1, 2_147_483_647)) errors.quantity = "Nhập số lượng trên đơn.";
  return errors;
}

/** Câu báo lỗi của một dòng; ưu tiên tên và số lượng vì đó là hai ô bắt buộc. */
export function rowProblem(row: DraftRow, position: number): string {
  const errors = rowErrors(row);
  return errors.name || errors.quantity
    ? `Dòng ${position} cần có tên thuốc và số lượng nguyên dương theo đơn giấy.`
    : `Dòng ${position}: số lần mỗi ngày từ 1 đến 24 và số ngày từ 1 đến 365.`;
}

/** Dòng mở sẵn ô sửa: AI chưa chắc, hoặc còn thiếu tên hay số lượng. */
export const opensForEdit = (row: DraftRow) => row.needsReview || Object.keys(rowErrors(row)).length > 0;

/** Chỉ lấy ngày kê đọc được từ đơn. Không có thì để trống cho khách chọn, không điền ngày hôm nay. */
export const prescribedDateOf = (view: Pick<ApiPrescriptionView, "prescribedDate">) => view.prescribedDate ?? "";

/** "2021-10-04" thành "Ngày 4 tháng 10 năm 2021", để không nhầm ngày với tháng. Chưa có ngày thì trả về "". */
export function dateInWords(date: string): string {
  const parts = /^(\d{4,})-(\d{2})-(\d{2})$/.exec(date);
  return parts ? `Ngày ${Number(parts[3])} tháng ${Number(parts[2])} năm ${Number(parts[1])}` : "";
}

/** Khoảng trống bên phải cho hai nút tròn tư vấn và AI. Trên điện thoại, nút của form nằm bên trái nên không cần. */
export const FLOATING_BUTTON_GUTTER = "sm:pr-20 min-[1440px]:pr-0";

/** Trả về câu báo lỗi, hoặc null khi ngày kê hợp lệ. Ngày dạng YYYY-MM-DD. */
export function prescribedDateError(date: string, today: string): string | null {
  if (!date) return "Hãy chọn ngày kê ghi trên đơn giấy.";
  if (date > today) return "Ngày kê không được sau hôm nay. Hãy xem lại đơn giấy.";
  return null;
}

/** "1 Viên mỗi lần · 2 lần mỗi ngày · 5 ngày". Trường chưa ghi thì bỏ qua; chưa ghi gì thì trả về "". */
export const dosageText = (line: Pick<ApiPrescriptionLine, "dosePerTime" | "timesPerDay" | "days">) =>
  [
    line.dosePerTime && `${line.dosePerTime} mỗi lần`,
    line.timesPerDay && `${line.timesPerDay} lần mỗi ngày`,
    line.days && `${line.days} ngày`,
  ]
    .filter(Boolean)
    .join(" · ");

const numberOrNull = (value: string) => (value.trim() ? Number(value) : null);

export function draftItems(rows: DraftRow[]): ApiPrescriptionDraft["items"] {
  return rows
    .filter((row) => !isBlankRow(row))
    .map((row) => ({
      ...(row.id ? { id: row.id } : {}),
      name: row.name.trim(),
      quantity: Number(row.quantity),
      usage: row.usage.trim(),
      dosePerTime: row.dosePerTime.trim() || null,
      timesPerDay: numberOrNull(row.timesPerDay),
      days: numberOrNull(row.days),
    }));
}

/** Dòng còn số lượng duyệt mà chưa có thuốc: backend sẽ từ chối, nên phải khớp hoặc đặt về 0. */
export const needsMedicine = (line: { medicineId: string; quantity: string }) =>
  !line.medicineId && Number(line.quantity) > 0;

export function unmatchedMessage(names: string[]): string {
  return `Chưa khớp thuốc cho ${names.map((n) => `"${n}"`).join(", ")}. Hãy chọn thuốc, hoặc bấm "Không có tại nhà thuốc" để đặt số lượng duyệt bằng 0.`;
}

export const reviewDosage = dosageOf;

/** API giữ số cũ khi nhận null, nên không thể xóa trắng số lần hoặc số ngày đã có. */
export function reviewErrors(line: ApiPrescriptionLine, fields: DosageFields): RowErrors {
  const errors = dosageErrors(fields);
  if (line.timesPerDay != null && !fields.timesPerDay.trim()) errors.timesPerDay = "Không được để trống.";
  if (line.days != null && !fields.days.trim()) errors.days = "Không được để trống.";
  return errors;
}

type ReviewItem = NonNullable<ApiPrescriptionDecision["items"]>[number];

/** Chỉ gửi trường dược sĩ thực sự sửa. Chuỗi trống nghĩa là xóa liều hoặc cách dùng. */
export function dosageChanges(
  line: ApiPrescriptionLine,
  fields: DosageFields,
): Pick<ReviewItem, "usage" | "dosePerTime" | "timesPerDay" | "days"> {
  const old = dosageOf(line);
  const changed = (key: keyof DosageFields) => fields[key].trim() !== old[key].trim();
  return {
    ...(changed("usage") ? { usage: fields.usage.trim() } : {}),
    ...(changed("dosePerTime") ? { dosePerTime: fields.dosePerTime.trim() } : {}),
    ...(changed("timesPerDay") ? { timesPerDay: numberOrNull(fields.timesPerDay) } : {}),
    ...(changed("days") ? { days: numberOrNull(fields.days) } : {}),
  };
}
