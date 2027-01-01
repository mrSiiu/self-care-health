import { describe, expect, it } from "vitest";
import { emergencyInfo } from "./emergency-info";

describe("emergencyInfo", () => {
  it("không cho in khi khách chưa khai gì", () => {
    expect(emergencyInfo({ allergies: [], allergyNote: " ", conditions: null, medicines: [] }).declared).toBe(false);
  });

  it("ghi Chưa khai ở mục trống, không ghi Không có", () => {
    const info = emergencyInfo({ allergies: [], conditions: "Hen phế quản", medicines: [] });
    expect(info).toEqual({
      declared: true,
      allergies: "Chưa khai",
      conditions: "Hen phế quản",
      medicines: "Chưa khai",
    });
  });

  it("vẫn hiện dị ứng khi khách chỉ ghi chú, chưa chọn hoạt chất", () => {
    expect(emergencyInfo({ allergies: [], allergyNote: "Phát ban khi tiêm", medicines: [] }).allergies).toBe(
      "Phát ban khi tiêm",
    );
    expect(emergencyInfo({ allergies: ["Penicillin"], allergyNote: "nặng", medicines: [] }).allergies).toBe(
      "Penicillin. Ghi chú: nặng",
    );
  });
});
