import { afterEach, describe, expect, it, vi } from "vitest";
import type { ApiPrescriptionLine } from "@/lib/api-client";
import {
  dateInWords,
  dosageChanges,
  dosageText,
  draftItems,
  emptyRow,
  isBlankRow,
  needsMedicine,
  opensForEdit,
  prescribedDateError,
  prescribedDateOf,
  reviewDosage,
  reviewErrors,
  rowErrors,
  rowProblem,
  rowFromLine,
  unmatchedMessage,
} from "./prescription-lines";

const line = (patch: Partial<ApiPrescriptionLine> = {}): ApiPrescriptionLine => ({
  id: "l-1",
  name: "Thuốc giả A",
  medicineId: null,
  requestedQuantity: 10,
  approvedQuantity: 0,
  usage: "Sau ăn",
  dosePerTime: "1 viên",
  timesPerDay: 2,
  days: 5,
  confidence: 0.99,
  boundingBox: null,
  edited: false,
  needsReview: false,
  ...patch,
});

describe("dòng thuốc của khách", () => {
  it("để trống trường null và báo cần nhập", () => {
    const row = rowFromLine(
      line({ name: null, requestedQuantity: null, usage: null, dosePerTime: null, timesPerDay: null, days: null }),
    );
    expect(row).toMatchObject({ name: "", quantity: "", usage: "", dosePerTime: "", timesPerDay: "", days: "" });
    expect(Object.keys(rowErrors(row)).sort()).toEqual(["name", "quantity"]);
  });

  it("gửi mã dòng của AI, không gửi mã cho dòng nhập tay", () => {
    const manual = { ...emptyRow(), name: " Thuốc giả B ", quantity: "3" };
    expect(draftItems([rowFromLine(line()), manual, emptyRow()])).toEqual([
      { id: "l-1", name: "Thuốc giả A", quantity: 10, usage: "Sau ăn", dosePerTime: "1 viên", timesPerDay: 2, days: 5 },
      { name: "Thuốc giả B", quantity: 3, usage: "", dosePerTime: null, timesPerDay: null, days: null },
    ]);
  });

  it("không âm thầm bỏ dòng AI thiếu tên", () => {
    const row = { ...rowFromLine(line({ name: null })), quantity: "" };
    expect(isBlankRow(row)).toBe(false);
    expect(rowErrors(row).name).toBeDefined();
  });

  it.each(["0", "-1", "1.5", "abc", " "])("từ chối số lượng %j", (quantity) => {
    expect(rowErrors({ ...rowFromLine(line()), quantity }).quantity).toBeDefined();
  });

  it("kiểm tra giới hạn số lần và số ngày", () => {
    const row = rowFromLine(line());
    expect(rowErrors({ ...row, timesPerDay: "25", days: "366" })).toHaveProperty("timesPerDay");
    expect(rowErrors({ ...row, timesPerDay: "25", days: "366" })).toHaveProperty("days");
    expect(rowErrors({ ...row, timesPerDay: "24", days: "365" })).toEqual({});
  });
});

describe("mở ô sửa sau khi AI đọc", () => {
  it("chỉ mở dòng cần kiểm tra hoặc còn thiếu", () => {
    expect(opensForEdit(rowFromLine(line()))).toBe(false);
    expect(opensForEdit(rowFromLine(line({ needsReview: true })))).toBe(true);
    expect(opensForEdit(rowFromLine(line({ requestedQuantity: null })))).toBe(true);
    expect(opensForEdit(emptyRow())).toBe(true);
  });
});

describe("ngày kê", () => {
  const today = "2027-01-02";

  afterEach(() => vi.useRealTimers());

  it("điền đúng ngày AI đọc được", () => {
    expect(prescribedDateOf({ prescribedDate: "2026-12-30" })).toBe("2026-12-30");
    expect(prescribedDateError("2026-12-30", today)).toBeNull();
  });

  it("để trống và bắt chọn khi AI không đọc được, không điền hôm nay", () => {
    vi.useFakeTimers({ now: new Date(`${today}T05:00:00Z`) });
    const date = prescribedDateOf({ prescribedDate: null });
    expect(date).toBe("");
    expect(prescribedDateError(date, today)).toMatch(/chọn ngày kê/);
  });

  it("viết ngày bằng chữ, không lẫn ngày với tháng", () => {
    expect(dateInWords("2021-10-04")).toBe("Ngày 4 tháng 10 năm 2021");
    expect(dateInWords("2021-04-10")).toBe("Ngày 10 tháng 4 năm 2021");
    expect(dateInWords("")).toBe("");
  });

  it("nhận ngày hôm nay khi khách tự chọn, chặn ngày sau hôm nay", () => {
    expect(prescribedDateError(today, today)).toBeNull();
    expect(prescribedDateError("2027-01-03", today)).toMatch(/sau hôm nay/);
  });
});

describe("dược sĩ khớp thuốc", () => {
  it("chỉ chặn dòng chưa có thuốc mà còn số lượng duyệt", () => {
    expect(needsMedicine({ medicineId: "", quantity: "24" })).toBe(true);
    expect(needsMedicine({ medicineId: "", quantity: "0" })).toBe(false);
    expect(needsMedicine({ medicineId: "m-1", quantity: "24" })).toBe(false);
  });

  it("nêu tên mọi dòng chưa khớp", () => {
    expect(unmatchedMessage(["Thuốc giả A", "Thuốc giả B"])).toContain('"Thuốc giả A", "Thuốc giả B"');
  });
});

describe("dược sĩ sửa cách dùng", () => {
  it("không gửi trường nào khi không sửa", () => {
    expect(dosageChanges(line(), reviewDosage(line()))).toEqual({});
  });

  it("chỉ gửi trường đã sửa, chuỗi trống để xóa", () => {
    const fields = { ...reviewDosage(line()), dosePerTime: "2 viên", timesPerDay: "3", usage: " " };
    expect(dosageChanges(line(), fields)).toEqual({ dosePerTime: "2 viên", timesPerDay: 3, usage: "" });
  });

  it("chặn xóa trắng số đã có, cho phép bỏ trống số chưa có", () => {
    const blank = { usage: "", dosePerTime: "", timesPerDay: "", days: "" };
    expect(Object.keys(reviewErrors(line(), blank)).sort()).toEqual(["days", "timesPerDay"]);
    expect(reviewErrors(line({ timesPerDay: null, days: null }), blank)).toEqual({});
  });
});

describe("dosageText", () => {
  it("ghi liều đã duyệt, bỏ qua trường chưa có", () => {
    expect(dosageText(line())).toBe("1 viên mỗi lần · 2 lần mỗi ngày · 5 ngày");
    expect(dosageText(line({ dosePerTime: null, days: null }))).toBe("2 lần mỗi ngày");
    expect(dosageText(line({ dosePerTime: null, timesPerDay: null, days: null }))).toBe("");
  });
});

describe("rowProblem", () => {
  it("nêu đúng ô sai của dòng", () => {
    const row = { ...emptyRow(), name: "Paracetamol 500 mg", quantity: "8" };
    expect(rowProblem({ ...row, quantity: "" }, 2)).toContain("Dòng 2 cần có tên thuốc và số lượng");
    expect(rowProblem({ ...row, timesPerDay: "30" }, 1)).toContain("số lần mỗi ngày từ 1 đến 24");
  });
});
