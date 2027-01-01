/** Mục trống nghĩa là khách chưa khai, không phải là khách không có. Ghi sai thành "Không có" sẽ nguy hiểm. */
export const NOT_DECLARED = "Chưa khai";

interface HealthInfo {
  allergies: string[];
  allergyNote?: string | null;
  conditions?: string | null;
  medicines: string[];
}

/** Nội dung thẻ khẩn cấp. Chỉ cho in khi khách đã khai ít nhất một mục. */
export function emergencyInfo({ allergies, allergyNote, conditions, medicines }: HealthInfo) {
  const allergyText = [allergies.join(", "), allergyNote?.trim()].filter(Boolean).join(". Ghi chú: ");
  const conditionText = conditions?.trim() ?? "";
  const medicineText = medicines.join(", ");
  return {
    declared: !!(allergyText || conditionText || medicineText),
    allergies: allergyText || NOT_DECLARED,
    conditions: conditionText || NOT_DECLARED,
    medicines: medicineText || NOT_DECLARED,
  };
}
