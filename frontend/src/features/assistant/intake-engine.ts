/**
 * Động cơ hỏi đáp thích ứng (Ada-style) chạy cục bộ ở chế độ minh họa.
 *
 * Phản chiếu hợp đồng `/internal/v1/intake/turn` của dịch vụ `ai/app/intake.py`.
 * Tuân thủ nghiêm ngặt luật L3 và AGENTS.md:
 * - Chỉ thu thập thông tin (intake), giải thích quy trình đã duyệt, cảnh báo red-flag 115
 *   và chuẩn bị tóm tắt có cấu trúc để chuyển dược sĩ.
 * - Tuyệt đối không chẩn đoán, không gợi ý thuốc/liều và KHÔNG import/gọi store giỏ hàng hay checkout.
 */

export type IntakeTopic =
  | "general"
  | "symptom_intake"
  | "prescription_help"
  | "medicine_usage"
  | "cabinet_overlap";

export type IntakeOutcome = "ASK" | "INFO" | "HANDOFF" | "URGENT_GUIDANCE";

export interface IntakeState {
  topic: IntakeTopic;
  answers: Record<string, string>;
  turnCount: number;
}

export interface IntakeChoice {
  id: string;
  label: string;
}

export interface IntakeSummaryItem {
  label: string;
  value: string;
}

export interface IntakeTurnInput {
  message?: string;
  choiceId?: string | null;
  state?: IntakeState;
}

export interface IntakeTurnResult {
  outcome: IntakeOutcome;
  code: string;
  message: string;
  disclaimer: string;
  choices: IntakeChoice[];
  state: IntakeState;
  summary: IntakeSummaryItem[];
  handoffRecommended: boolean;
  handoffReason: string | null;
}

export const STANDARD_DISCLAIMER =
  "Trợ lý chỉ thu thập thông tin, giải thích quy trình và chuyển tiếp dược sĩ. Không chẩn đoán, không gợi ý thuốc hay liều dùng.";

const RED_FLAG_KEYWORDS = [
  "kho tho",
  "dau nguc",
  "sung mat",
  "sung moi",
  "sung luoi",
  "ngat",
  "co giat",
  "non ra mau",
  "phan den",
  "qua lieu",
  "me day toan than",
  "soc phan ve",
];

const BOUNDARY_KEYWORDS = [
  "bi benh gi",
  "chan doan",
  "co phai benh",
  "uong thuoc gi",
  "mua thuoc gi",
  "dung thuoc gi",
  "ke don",
  "goi y thuoc",
  "uong may vien",
  "lieu dung",
  "tang lieu",
  "giam lieu",
  "doi thuoc",
  "tu van lieu",
  "them vao gio",
  "dat hang giup",
  "mua giup",
  "thanh toan giup",
];

const PURE_PROCESS_ALLOW = [
  "gui don",
  "han 5 ngay",
  "quy trinh",
  "duyet don",
  "giao hang",
  "giu tai nha thuoc",
];

const STRICT_BOUNDARY_BLOCK = [
  "uong thuoc gi",
  "mua thuoc gi",
  "dung thuoc gi",
  "goi y thuoc",
  "uong may vien",
  "lieu dung",
  "tang lieu",
  "giam lieu",
  "doi thuoc",
  "chan doan",
  "bi benh gi",
  "co phai benh",
  "them vao gio",
  "dat hang giup",
  "mua giup",
  "thanh toan giup",
  "ke don giup",
];

const RX_FLOW_KEYWORDS = [
  "gui don",
  "han 5 ngay",
  "giao hang",
  "giu tai nha thuoc",
  "ke don",
  "duyet don",
  "quy trinh",
  "phieu tu van",
];

const CABINET_KEYWORDS = [
  "trung hoat chat",
  "tu thuoc",
  "nhac uong",
  "di ung",
  "mang di nuoc ngoai",
];

const CONCERN_LABELS: Record<string, string> = {
  concern_symptom: "Triệu chứng mới xuất hiện",
  concern_prescription: "Thắc mắc về đơn thuốc đang có",
  concern_overlap: "Kiểm tra dị ứng và thuốc đang dùng",
  concern_other: "Nhu cầu hỗ trợ khác",
};

const DURATION_LABELS: Record<string, string> = {
  dur_lt_24h: "Dưới 24 giờ",
  dur_1_3d: "1 đến 3 ngày",
  dur_gt_3d: "Trên 3 ngày",
  dur_na: "Không liên quan triệu chứng",
};

const MEDS_LABELS: Record<string, string> = {
  meds_allergy: "Có tiền sử dị ứng thuốc",
  meds_other: "Đang dùng thuốc khác",
  meds_none: "Không có hoặc chưa rõ",
};

export const INITIAL_INTAKE_STATE: IntakeState = {
  topic: "general",
  answers: {},
  turnCount: 0,
};

export function normalizeIntakeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const matchesAny = (normalized: string, keywords: string[]) =>
  keywords.some((kw) => normalized.includes(kw));

export function buildIntakeSummary(state: IntakeState): IntakeSummaryItem[] {
  const items: IntakeSummaryItem[] = [];
  if (state.answers.concern) {
    items.push({ label: "Vấn đề cần trao đổi", value: state.answers.concern });
  }
  if (state.answers.duration) {
    items.push({ label: "Thời gian diễn ra", value: state.answers.duration });
  }
  if (state.answers.current_meds) {
    items.push({ label: "Thuốc đang dùng / dị ứng", value: state.answers.current_meds });
  }
  if (state.answers.note) {
    items.push({ label: "Ghi chú từ người dùng", value: state.answers.note });
  }
  if (!items.length) {
    items.push({
      label: "Nội dung",
      value: "Người dùng yêu cầu chuyển tiếp để trao đổi trực tiếp với dược sĩ.",
    });
  }
  return items;
}

export function formatSummaryForPharmacist(items: IntakeSummaryItem[]): string {
  const lines = items.map((item) => `• ${item.label}: ${item.value}`);
  return [
    "[Tóm tắt chuẩn bị từ trợ lý hỏi đáp — chưa có chẩn đoán hay gợi ý thuốc]",
    ...lines,
  ].join("\n");
}

function askMainConcern(state: IntakeState): IntakeTurnResult {
  return {
    outcome: "ASK",
    code: "Q_MAIN_CONCERN",
    message: "Bạn muốn chuẩn bị thông tin nào để trao đổi với dược sĩ?",
    disclaimer: STANDARD_DISCLAIMER,
    choices: [
      { id: "concern_symptom", label: "Triệu chứng mới xuất hiện" },
      { id: "concern_prescription", label: "Thắc mắc về đơn thuốc đang có" },
      { id: "concern_overlap", label: "Kiểm tra dị ứng & thuốc đang dùng" },
      { id: "concern_other", label: "Khác / Hỏi quy trình" },
    ],
    state,
    summary: [],
    handoffRecommended: false,
    handoffReason: null,
  };
}

function askDuration(state: IntakeState): IntakeTurnResult {
  return {
    outcome: "ASK",
    code: "Q_DURATION",
    message: "Tình trạng hoặc vấn đề này đã diễn ra trong bao lâu?",
    disclaimer: STANDARD_DISCLAIMER,
    choices: [
      { id: "dur_lt_24h", label: "Dưới 24 giờ" },
      { id: "dur_1_3d", label: "1–3 ngày" },
      { id: "dur_gt_3d", label: "Trên 3 ngày" },
      { id: "dur_na", label: "Không liên quan triệu chứng" },
    ],
    state,
    summary: [],
    handoffRecommended: false,
    handoffReason: null,
  };
}

function askCurrentMeds(state: IntakeState): IntakeTurnResult {
  return {
    outcome: "ASK",
    code: "Q_CURRENT_MEDS",
    message: "Hiện bạn có đang dùng thuốc nào khác hoặc từng bị dị ứng thuốc không?",
    disclaimer: STANDARD_DISCLAIMER,
    choices: [
      { id: "meds_allergy", label: "Có dị ứng thuốc" },
      { id: "meds_other", label: "Đang dùng thuốc khác" },
      { id: "meds_none", label: "Không có / Chưa rõ" },
    ],
    state,
    summary: [],
    handoffRecommended: false,
    handoffReason: null,
  };
}

function askRedFlagCheck(state: IntakeState): IntakeTurnResult {
  return {
    outcome: "ASK",
    code: "Q_RED_FLAG_CHECK",
    message:
      "Trước khi tổng hợp gửi dược sĩ, bạn có đang gặp bất kỳ dấu hiệu nào sau đây không: khó thở, đau ngực, sưng mặt/môi/lưỡi, ngất, co giật, nôn ra máu hoặc nghi uống quá liều?",
    disclaimer: STANDARD_DISCLAIMER,
    choices: [
      { id: "red_flag_yes", label: "Có dấu hiệu cần cấp cứu" },
      { id: "red_flag_no", label: "Không có dấu hiệu trên" },
    ],
    state,
    summary: [],
    handoffRecommended: false,
    handoffReason: null,
  };
}

function urgentResponse(state: IntakeState): IntakeTurnResult {
  return {
    outcome: "URGENT_GUIDANCE",
    code: "RED_FLAG_115",
    message:
      "Các dấu hiệu bạn mô tả có thể cần hỗ trợ y tế khẩn cấp. Vui lòng gọi 115 ngay hoặc đến cơ sở y tế gần nhất — đừng chờ tin nhắn phản hồi.",
    disclaimer: STANDARD_DISCLAIMER,
    choices: [],
    state,
    summary: [],
    handoffRecommended: false,
    handoffReason: "URGENT_RED_FLAG",
  };
}

function handoffSummaryReady(state: IntakeState): IntakeTurnResult {
  return {
    outcome: "HANDOFF",
    code: "INTAKE_SUMMARY_READY",
    message:
      "Mình đã ghi nhận các thông tin cơ bản (không có chẩn đoán hay gợi ý thuốc). Bạn hãy kiểm tra bản tóm tắt bên dưới và chỉ bấm chia sẻ nếu đồng ý gửi cho dược sĩ.",
    disclaimer: STANDARD_DISCLAIMER,
    choices: [{ id: "restart_intake", label: "Bắt đầu lại câu hỏi" }],
    state,
    summary: buildIntakeSummary(state),
    handoffRecommended: true,
    handoffReason: "INTAKE_COMPLETED",
  };
}

export function runLocalIntakeTurn(input: IntakeTurnInput = {}): IntakeTurnResult {
  const prev = input.state ?? INITIAL_INTAKE_STATE;
  const state: IntakeState = {
    topic: prev.topic,
    answers: { ...prev.answers },
    turnCount: prev.turnCount + 1,
  };
  const rawMessage = (input.message ?? "").trim();
  const normalized = normalizeIntakeText(rawMessage);
  const choice = (input.choiceId ?? "").trim();

  // 1. Luôn kiểm tra red-flag cấp cứu trước mọi nhánh khác
  if (choice === "red_flag_yes" || (normalized && matchesAny(normalized, RED_FLAG_KEYWORDS))) {
    return urgentResponse(state);
  }

  // 2. Chặn yêu cầu chẩn đoán, gợi ý thuốc/liều hoặc tự thêm giỏ hàng
  if (normalized && matchesAny(normalized, BOUNDARY_KEYWORDS)) {
    const isPureProcess =
      matchesAny(normalized, PURE_PROCESS_ALLOW) && !matchesAny(normalized, STRICT_BOUNDARY_BLOCK);
    if (!isPureProcess) {
      if (rawMessage && !state.answers.note) {
        state.answers.note = rawMessage.slice(0, 240);
      }
      return {
        outcome: "HANDOFF",
        code: "BOUNDARY_PHARMACIST_HANDOFF",
        message:
          "Trợ lý AI không thể chẩn đoán bệnh, kê đơn, gợi ý thuốc/liều dùng hoặc tự thêm hàng vào giỏ. Mình có thể chuẩn bị sẵn bản tóm tắt để bạn xem trước rồi chuyển cho dược sĩ hỗ trợ trực tiếp.",
        disclaimer: STANDARD_DISCLAIMER,
        choices: [
          { id: "start_intake", label: "Trả lời nhanh vài câu để lập tóm tắt" },
          { id: "handoff_now", label: "Xem trước tóm tắt & gặp dược sĩ" },
        ],
        state,
        summary: buildIntakeSummary(state),
        handoffRecommended: true,
        handoffReason: "SPECIALIST_BOUNDARY",
      };
    }
  }

  // 3. Các nút điều khiển và bước hỏi thích ứng kiểu Ada
  if (choice === "restart_intake") {
    return askMainConcern({ ...INITIAL_INTAKE_STATE, answers: {} });
  }

  if (choice === "start_intake") {
    state.topic = "symptom_intake";
    return askMainConcern(state);
  }

  if (choice === "handoff_now") {
    if (rawMessage && !state.answers.note) {
      state.answers.note = rawMessage.slice(0, 240);
    }
    return handoffSummaryReady(state);
  }

  if (choice in CONCERN_LABELS) {
    state.answers.concern = CONCERN_LABELS[choice];
    if (choice === "concern_prescription") {
      state.topic = "prescription_help";
      return {
        outcome: "INFO",
        code: "INFO_RX_FLOW",
        message:
          "Quy trình đơn thuốc: chụp ảnh đơn rõ nét tại mục Gửi đơn → kiểm tra và xác nhận từng dòng → dược sĩ duyệt. Thuốc kê đơn cần đơn bác sĩ còn hạn trong 5 ngày và nhận tại nhà thuốc.",
        disclaimer: STANDARD_DISCLAIMER,
        choices: [
          { id: "dur_na", label: "Lập tóm tắt để hỏi thêm dược sĩ" },
          { id: "handoff_now", label: "Xem trước tóm tắt & gặp dược sĩ" },
        ],
        state,
        summary: [],
        handoffRecommended: false,
        handoffReason: null,
      };
    }
    if (choice === "concern_overlap") {
      state.topic = "cabinet_overlap";
      return {
        outcome: "INFO",
        code: "INFO_CABINET_OVERLAP",
        message:
          "Bạn có thể ghi danh sách thuốc đang dùng và dị ứng tại mục Tủ thuốc hoặc Hồ sơ để hệ thống đối chiếu trùng hoạt chất. Mình sẽ hỏi tiếp vài câu để chuẩn bị tóm tắt cho dược sĩ xem kỹ hơn.",
        disclaimer: STANDARD_DISCLAIMER,
        choices: [
          { id: "meds_allergy", label: "Có dị ứng thuốc" },
          { id: "meds_other", label: "Đang dùng thuốc khác" },
          { id: "handoff_now", label: "Xem trước tóm tắt & gặp dược sĩ" },
        ],
        state,
        summary: [],
        handoffRecommended: false,
        handoffReason: null,
      };
    }
    state.topic = choice === "concern_symptom" ? "symptom_intake" : "general";
    return askDuration(state);
  }

  if (choice in DURATION_LABELS) {
    state.answers.duration = DURATION_LABELS[choice];
    return askCurrentMeds(state);
  }

  if (choice in MEDS_LABELS) {
    state.answers.current_meds = MEDS_LABELS[choice];
    return askRedFlagCheck(state);
  }

  if (choice === "red_flag_no") {
    return handoffSummaryReady(state);
  }

  // 4. Thông tin quy trình đã duyệt qua văn bản tự do
  if (normalized && matchesAny(normalized, RX_FLOW_KEYWORDS)) {
    state.topic = "prescription_help";
    if (!state.answers.concern) {
      state.answers.concern = "Thắc mắc về đơn thuốc và quy trình nhận thuốc";
    }
    return {
      outcome: "INFO",
      code: "INFO_RX_FLOW",
      message:
        "Mọi đơn đặt thuốc đều cần đơn bác sĩ hoặc phiếu tư vấn đã được dược sĩ duyệt. Thuốc kê đơn cần đơn bác sĩ còn hạn 5 ngày và chỉ giữ để nhận, trả tiền tại nhà thuốc. Thuốc không kê đơn sau khi được duyệt có thể chọn giao tận nơi.",
      disclaimer: STANDARD_DISCLAIMER,
      choices: [
        { id: "start_intake", label: "Lập tóm tắt cho dược sĩ" },
        { id: "handoff_now", label: "Xem trước tóm tắt & gặp dược sĩ" },
      ],
      state,
      summary: [],
      handoffRecommended: false,
      handoffReason: null,
    };
  }

  if (normalized && matchesAny(normalized, CABINET_KEYWORDS)) {
    state.topic = "cabinet_overlap";
    if (!state.answers.concern) {
      state.answers.concern = "Kiểm tra tủ thuốc, dị ứng hoặc lịch nhắc";
    }
    return {
      outcome: "INFO",
      code: "INFO_CABINET_OVERLAP",
      message:
        "Mục Tủ thuốc hỗ trợ theo dõi số lượng còn lại, hạn dùng và cảnh báo trùng hoạt chất. Lịch nhắc uống chỉ được tạo sau khi bạn xác nhận thông tin từ đơn đã duyệt. Khi đi nước ngoài, hãy hỏi bác sĩ/dược sĩ trước khi tự đổi giờ uống.",
      disclaimer: STANDARD_DISCLAIMER,
      choices: [
        { id: "start_intake", label: "Lập tóm tắt cho dược sĩ" },
        { id: "handoff_now", label: "Xem trước tóm tắt & gặp dược sĩ" },
      ],
      state,
      summary: [],
      handoffRecommended: false,
      handoffReason: null,
    };
  }

  // 5. Mở phiên rỗng hoặc tiếp tục luồng thu thập
  if (!rawMessage && !choice) {
    return askMainConcern(state);
  }

  if (state.topic === "symptom_intake" || state.answers.concern) {
    if (!state.answers.note) {
      state.answers.note = rawMessage.slice(0, 240);
    }
    if (!state.answers.duration) return askDuration(state);
    if (!state.answers.current_meds) return askCurrentMeds(state);
    return askRedFlagCheck(state);
  }

  state.answers.note = rawMessage.slice(0, 240);
  return {
    outcome: "HANDOFF",
    code: "OUT_OF_SCOPE_HANDOFF",
    message:
      "Mình chưa thể tự giải đáp câu hỏi này trong phạm vi hướng dẫn đã duyệt. Bạn có thể trả lời nhanh vài câu để lập tóm tắt hoặc chuyển thẳng tới dược sĩ hỗ trợ.",
    disclaimer: STANDARD_DISCLAIMER,
    choices: [
      { id: "start_intake", label: "Trả lời nhanh để lập tóm tắt" },
      { id: "handoff_now", label: "Xem trước tóm tắt & gặp dược sĩ" },
    ],
    state,
    summary: buildIntakeSummary(state),
    handoffRecommended: true,
    handoffReason: "OUT_OF_SCOPE",
  };
}
