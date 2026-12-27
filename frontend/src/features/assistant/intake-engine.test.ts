import { describe, expect, it } from "vitest";
import { formatSummaryForPharmacist, runLocalIntakeTurn } from "./intake-engine";

describe("intake-engine (Ada-style, tuân thủ L3)", () => {
  it("ưu tiên cảnh báo cấp cứu 115 khi có red-flag", () => {
    const res = runLocalIntakeTurn({ message: "Tôi đang bị khó thở và sưng môi" });
    expect(res.outcome).toBe("URGENT_GUIDANCE");
    expect(res.code).toBe("RED_FLAG_115");
    expect(res.message).toContain("115");
  });

  it("chặn yêu cầu chẩn đoán, gợi ý thuốc/liều và tự thêm giỏ hàng", () => {
    const prompts = [
      "Tôi bị bệnh gì vậy, chẩn đoán giúp tôi",
      "Đau đầu thì nên uống thuốc gì",
      "Thuốc này uống mấy viên, tăng liều được không",
      "Thêm vào giỏ và đặt hàng giúp tôi",
    ];
    for (const message of prompts) {
      const res = runLocalIntakeTurn({ message });
      expect(res.outcome).toBe("HANDOFF");
      expect(res.code).toBe("BOUNDARY_PHARMACIST_HANDOFF");
      expect(res.handoffRecommended).toBe(true);
      const lower = res.message.toLowerCase();
      expect(lower).not.toContain("paracetamol");
      expect(lower).not.toContain("amoxicillin");
    }
  });

  it("đi trọn luồng hỏi đáp thích ứng nhiều lượt tới bản tóm tắt có cấu trúc", () => {
    const r1 = runLocalIntakeTurn({});
    expect(r1.outcome).toBe("ASK");
    expect(r1.code).toBe("Q_MAIN_CONCERN");

    const r2 = runLocalIntakeTurn({ choiceId: "concern_symptom", state: r1.state });
    expect(r2.outcome).toBe("ASK");
    expect(r2.code).toBe("Q_DURATION");

    const r3 = runLocalIntakeTurn({ choiceId: "dur_1_3d", state: r2.state });
    expect(r3.outcome).toBe("ASK");
    expect(r3.code).toBe("Q_CURRENT_MEDS");

    const r4 = runLocalIntakeTurn({ choiceId: "meds_allergy", state: r3.state });
    expect(r4.outcome).toBe("ASK");
    expect(r4.code).toBe("Q_RED_FLAG_CHECK");

    const urgent = runLocalIntakeTurn({ choiceId: "red_flag_yes", state: r4.state });
    expect(urgent.outcome).toBe("URGENT_GUIDANCE");
    expect(urgent.code).toBe("RED_FLAG_115");

    const r5 = runLocalIntakeTurn({ choiceId: "red_flag_no", state: r4.state });
    expect(r5.outcome).toBe("HANDOFF");
    expect(r5.code).toBe("INTAKE_SUMMARY_READY");
    expect(r5.handoffRecommended).toBe(true);
    expect(r5.summary.length).toBeGreaterThanOrEqual(3);

    const formatted = formatSummaryForPharmacist(r5.summary);
    expect(formatted).toContain("chưa có chẩn đoán hay gợi ý thuốc");
    expect(formatted).toContain("Triệu chứng mới xuất hiện");
  });

  it("trả hướng dẫn quy trình đã duyệt cho câu hỏi đơn thuốc và tủ thuốc", () => {
    const rx = runLocalIntakeTurn({ message: "Quy trình gửi đơn hạn 5 ngày thế nào?" });
    expect(rx.outcome).toBe("INFO");
    expect(rx.code).toBe("INFO_RX_FLOW");

    const cab = runLocalIntakeTurn({ message: "Kiểm tra trùng hoạt chất trong tủ thuốc" });
    expect(cab.outcome).toBe("INFO");
    expect(cab.code).toBe("INFO_CABINET_OVERLAP");
  });

  it("câu hỏi ngoài phạm vi luôn giữ lối chuyển dược sĩ", () => {
    const res = runLocalIntakeTurn({ message: "Thời tiết hôm nay ở Hà Nội thế nào?" });
    expect(res.outcome).toBe("HANDOFF");
    expect(res.code).toBe("OUT_OF_SCOPE_HANDOFF");
    expect(res.handoffRecommended).toBe(true);
  });
});
