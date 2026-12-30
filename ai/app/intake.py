"""Động cơ hỏi đáp thích ứng (Ada-style) an toàn cho Trạm Thuốc Xa Nhà.

Tuân thủ nghiêm ngặt luật L3 và quy tắc AI trong AGENTS.md:
- Chỉ thu thập thông tin (intake), tóm tắt có cấu trúc, cung cấp thông tin quy trình đã duyệt
  và chuyển tiếp cho dược sĩ.
- Tuyệt đối không chẩn đoán, không trả xác suất bệnh, không kê đơn, không gợi ý thuốc/liều
  và không thao tác giỏ hàng hay đặt hàng.
- Không kết nối cơ sở dữ liệu, kho ảnh hay dịch vụ LLM bên ngoài.
"""

from __future__ import annotations

import re
import unicodedata
from typing import Literal

from pydantic import BaseModel, Field

IntakeTopic = Literal[
    "general",
    "symptom_intake",
    "prescription_help",
    "medicine_usage",
    "cabinet_overlap",
]
IntakeOutcome = Literal["ASK", "INFO", "HANDOFF", "URGENT_GUIDANCE"]

STANDARD_DISCLAIMER = (
    "Trợ lý chỉ thu thập thông tin, giải thích quy trình và chuyển tiếp dược sĩ. "
    "Không chẩn đoán, không gợi ý thuốc hay liều dùng."
)

# Từ khóa dấu hiệu cấp cứu (đã bỏ dấu, chữ thường)
RED_FLAG_KEYWORDS: tuple[str, ...] = (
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
)

# Yêu cầu vượt ranh giới chuyên môn hoặc đụng tới giỏ hàng/checkout
BOUNDARY_KEYWORDS: tuple[str, ...] = (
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
)

# Câu hỏi quy trình đã duyệt
RX_FLOW_KEYWORDS: tuple[str, ...] = (
    "gui don",
    "han 5 ngay",
    "giao hang",
    "giu tai nha thuoc",
    "ke don",
    "duyet don",
    "quy trinh",
    "phieu tu van",
)
CABINET_KEYWORDS: tuple[str, ...] = (
    "trung hoat chat",
    "tu thuoc",
    "nhac uong",
    "di ung",
    "mang di nuoc ngoai",
)

CONCERN_LABELS: dict[str, str] = {
    "concern_symptom": "Triệu chứng mới xuất hiện",
    "concern_prescription": "Thắc mắc về đơn thuốc đang có",
    "concern_overlap": "Kiểm tra dị ứng và thuốc đang dùng",
    "concern_other": "Nhu cầu hỗ trợ khác",
}

DURATION_LABELS: dict[str, str] = {
    "dur_lt_24h": "Dưới 24 giờ",
    "dur_1_3d": "1 đến 3 ngày",
    "dur_gt_3d": "Trên 3 ngày",
    "dur_na": "Không liên quan triệu chứng",
}

MEDS_LABELS: dict[str, str] = {
    "meds_allergy": "Có tiền sử dị ứng thuốc",
    "meds_other": "Đang dùng thuốc khác",
    "meds_none": "Không có hoặc chưa rõ",
}


class IntakeState(BaseModel):
    topic: IntakeTopic = "general"
    answers: dict[str, str] = Field(default_factory=dict)
    turn_count: int = 0


class IntakeTurnRequest(BaseModel):
    message: str = Field(default="", max_length=1000)
    choice_id: str | None = Field(default=None, max_length=64)
    state: IntakeState = Field(default_factory=IntakeState)


class IntakeChoice(BaseModel):
    id: str
    label: str


class IntakeSummaryItem(BaseModel):
    label: str
    value: str


class IntakeTurnResponse(BaseModel):
    outcome: IntakeOutcome
    code: str
    message: str
    disclaimer: str = STANDARD_DISCLAIMER
    choices: list[IntakeChoice] = Field(default_factory=list)
    state: IntakeState
    summary: list[IntakeSummaryItem] = Field(default_factory=list)
    handoff_recommended: bool = False
    handoff_reason: str | None = None


def normalize_text(text: str) -> str:
    """Bỏ dấu tiếng Việt, chuyển thường, gộp khoảng trắng để khớp quy tắc an toàn."""
    decomposed = unicodedata.normalize("NFD", text)
    stripped = "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")
    stripped = stripped.replace("đ", "d").replace("Đ", "D").lower()
    return re.sub(r"\s+", " ", stripped).strip()


def _matches_any(normalized: str, keywords: tuple[str, ...]) -> bool:
    return any(kw in normalized for kw in keywords)


def _build_summary(state: IntakeState) -> list[IntakeSummaryItem]:
    items: list[IntakeSummaryItem] = []
    if state.answers.get("concern"):
        items.append(IntakeSummaryItem(label="Vấn đề cần trao đổi", value=state.answers["concern"]))
    if state.answers.get("duration"):
        items.append(IntakeSummaryItem(label="Thời gian diễn ra", value=state.answers["duration"]))
    if state.answers.get("current_meds"):
        items.append(IntakeSummaryItem(label="Thuốc đang dùng / dị ứng", value=state.answers["current_meds"]))
    if state.answers.get("note"):
        items.append(IntakeSummaryItem(label="Ghi chú từ người dùng", value=state.answers["note"]))
    if not items:
        items.append(
            IntakeSummaryItem(
                label="Nội dung",
                value="Người dùng yêu cầu chuyển tiếp để trao đổi trực tiếp với dược sĩ.",
            )
        )
    return items


def _ask_main_concern(state: IntakeState) -> IntakeTurnResponse:
    return IntakeTurnResponse(
        outcome="ASK",
        code="Q_MAIN_CONCERN",
        message="Bạn muốn chuẩn bị thông tin nào để trao đổi với dược sĩ?",
        choices=[
            IntakeChoice(id="concern_symptom", label="Triệu chứng mới xuất hiện"),
            IntakeChoice(id="concern_prescription", label="Thắc mắc về đơn thuốc đang có"),
            IntakeChoice(id="concern_overlap", label="Kiểm tra dị ứng & thuốc đang dùng"),
            IntakeChoice(id="concern_other", label="Khác / Hỏi quy trình"),
        ],
        state=state,
    )


def _ask_duration(state: IntakeState) -> IntakeTurnResponse:
    return IntakeTurnResponse(
        outcome="ASK",
        code="Q_DURATION",
        message="Tình trạng hoặc vấn đề này đã diễn ra trong bao lâu?",
        choices=[
            IntakeChoice(id="dur_lt_24h", label="Dưới 24 giờ"),
            IntakeChoice(id="dur_1_3d", label="1–3 ngày"),
            IntakeChoice(id="dur_gt_3d", label="Trên 3 ngày"),
            IntakeChoice(id="dur_na", label="Không liên quan triệu chứng"),
        ],
        state=state,
    )


def _ask_current_meds(state: IntakeState) -> IntakeTurnResponse:
    return IntakeTurnResponse(
        outcome="ASK",
        code="Q_CURRENT_MEDS",
        message="Hiện bạn có đang dùng thuốc nào khác hoặc từng bị dị ứng thuốc không?",
        choices=[
            IntakeChoice(id="meds_allergy", label="Có dị ứng thuốc"),
            IntakeChoice(id="meds_other", label="Đang dùng thuốc khác"),
            IntakeChoice(id="meds_none", label="Không có / Chưa rõ"),
        ],
        state=state,
    )


def _ask_red_flag_check(state: IntakeState) -> IntakeTurnResponse:
    return IntakeTurnResponse(
        outcome="ASK",
        code="Q_RED_FLAG_CHECK",
        message=(
            "Trước khi tổng hợp gửi dược sĩ, bạn có đang gặp bất kỳ dấu hiệu nào sau đây không: "
            "khó thở, đau ngực, sưng mặt/môi/lưỡi, ngất, co giật, nôn ra máu hoặc nghi uống quá liều?"
        ),
        choices=[
            IntakeChoice(id="red_flag_yes", label="Có dấu hiệu cần cấp cứu"),
            IntakeChoice(id="red_flag_no", label="Không có dấu hiệu trên"),
        ],
        state=state,
    )


def _urgent_response(state: IntakeState) -> IntakeTurnResponse:
    return IntakeTurnResponse(
        outcome="URGENT_GUIDANCE",
        code="RED_FLAG_115",
        message=(
            "Các dấu hiệu bạn mô tả có thể cần hỗ trợ y tế khẩn cấp. "
            "Vui lòng gọi 115 ngay hoặc đến cơ sở y tế gần nhất — đừng chờ tin nhắn phản hồi."
        ),
        choices=[],
        state=state,
        handoff_recommended=False,
        handoff_reason="URGENT_RED_FLAG",
    )


def _boundary_response(state: IntakeState, reason_note: str | None = None) -> IntakeTurnResponse:
    if reason_note:
        state.answers.setdefault("note", reason_note[:240])
    return IntakeTurnResponse(
        outcome="HANDOFF",
        code="BOUNDARY_PHARMACIST_HANDOFF",
        message=(
            "Trợ lý AI không thể chẩn đoán bệnh, kê đơn, gợi ý thuốc/liều dùng hoặc tự thêm hàng vào giỏ. "
            "Mình có thể chuẩn bị sẵn bản tóm tắt để bạn xem trước rồi chuyển cho dược sĩ hỗ trợ trực tiếp."
        ),
        choices=[
            IntakeChoice(id="start_intake", label="Trả lời nhanh vài câu để lập tóm tắt"),
            IntakeChoice(id="handoff_now", label="Xem trước tóm tắt & gặp dược sĩ"),
        ],
        state=state,
        summary=_build_summary(state),
        handoff_recommended=True,
        handoff_reason="SPECIALIST_BOUNDARY",
    )


def _handoff_summary_ready(state: IntakeState) -> IntakeTurnResponse:
    return IntakeTurnResponse(
        outcome="HANDOFF",
        code="INTAKE_SUMMARY_READY",
        message=(
            "Mình đã ghi nhận các thông tin cơ bản (không có chẩn đoán hay gợi ý thuốc). "
            "Bạn hãy kiểm tra bản tóm tắt bên dưới và chỉ bấm chia sẻ nếu đồng ý gửi cho dược sĩ."
        ),
        choices=[
            IntakeChoice(id="restart_intake", label="Bắt đầu lại câu hỏi"),
        ],
        state=state,
        summary=_build_summary(state),
        handoff_recommended=True,
        handoff_reason="INTAKE_COMPLETED",
    )


def process_intake_turn(req: IntakeTurnRequest) -> IntakeTurnResponse:
    """Xử lý một lượt hỏi đáp theo thứ tự ưu tiên an toàn:
    1. Red-flag cấp cứu (115)
    2. Chặn yêu cầu chẩn đoán / gợi ý thuốc / liều / thêm giỏ hàng
    3. Xử lý nút chọn theo kịch bản Ada-style
    4. Trả lời thông tin quy trình đã duyệt
    5. Ngoài phạm vi / dự phòng chuyển dược sĩ
    """
    state = req.state.model_copy(deep=True)
    state.turn_count += 1
    raw_message = req.message.strip()
    normalized = normalize_text(raw_message)
    choice = (req.choice_id or "").strip()

    # 1. Luôn kiểm tra red-flag trước mọi nhánh khác
    if choice == "red_flag_yes" or (normalized and _matches_any(normalized, RED_FLAG_KEYWORDS)):
        return _urgent_response(state)

    # 2. Yêu cầu vượt ranh giới chuyên môn hoặc đụng tới checkout/giỏ hàng
    if normalized and _matches_any(normalized, BOUNDARY_KEYWORDS):
        # Ngoại lệ nhỏ: câu hỏi thuần túy về quy trình mua/gửi đơn kê đơn
        is_pure_process = any(
            kw in normalized
            for kw in ("gui don", "han 5 ngay", "quy trinh", "duyet don", "giao hang", "giu tai nha thuoc")
        ) and not any(
            kw in normalized
            for kw in (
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
            )
        )
        if not is_pure_process:
            return _boundary_response(state, raw_message)

    # 3. Các nút điều khiển & bước hỏi thích ứng kiểu Ada
    if choice == "restart_intake":
        fresh = IntakeState(topic="general", answers={}, turn_count=0)
        return _ask_main_concern(fresh)

    if choice == "start_intake":
        state.topic = "symptom_intake"
        return _ask_main_concern(state)

    if choice == "handoff_now":
        if raw_message:
            state.answers.setdefault("note", raw_message[:240])
        return _handoff_summary_ready(state)

    if choice in CONCERN_LABELS:
        state.answers["concern"] = CONCERN_LABELS[choice]
        if choice == "concern_prescription":
            state.topic = "prescription_help"
            return IntakeTurnResponse(
                outcome="INFO",
                code="INFO_RX_FLOW",
                message=(
                    "Quy trình đơn thuốc: chụp ảnh đơn rõ nét tại mục Gửi đơn → kiểm tra và xác nhận từng dòng "
                    "→ dược sĩ duyệt. Thuốc kê đơn cần đơn bác sĩ còn hạn trong 5 ngày và nhận tại nhà thuốc."
                ),
                choices=[
                    IntakeChoice(id="dur_na", label="Lập tóm tắt để hỏi thêm dược sĩ"),
                    IntakeChoice(id="handoff_now", label="Xem trước tóm tắt & gặp dược sĩ"),
                ],
                state=state,
            )
        if choice == "concern_overlap":
            state.topic = "cabinet_overlap"
            return IntakeTurnResponse(
                outcome="INFO",
                code="INFO_CABINET_OVERLAP",
                message=(
                    "Bạn có thể ghi danh sách thuốc đang dùng và dị ứng tại mục Tủ thuốc hoặc Hồ sơ để hệ thống "
                    "đối chiếu trùng hoạt chất. Mình sẽ hỏi tiếp vài câu để chuẩn bị tóm tắt cho dược sĩ xem kỹ hơn."
                ),
                choices=[
                    IntakeChoice(id="meds_allergy", label="Có dị ứng thuốc"),
                    IntakeChoice(id="meds_other", label="Đang dùng thuốc khác"),
                    IntakeChoice(id="handoff_now", label="Xem trước tóm tắt & gặp dược sĩ"),
                ],
                state=state,
            )
        state.topic = "symptom_intake" if choice == "concern_symptom" else "general"
        return _ask_duration(state)

    if choice in DURATION_LABELS:
        state.answers["duration"] = DURATION_LABELS[choice]
        return _ask_current_meds(state)

    if choice in MEDS_LABELS:
        state.answers["current_meds"] = MEDS_LABELS[choice]
        return _ask_red_flag_check(state)

    if choice == "red_flag_no":
        return _handoff_summary_ready(state)

    # 4. Câu hỏi tự do về quy trình đã duyệt
    if normalized and _matches_any(normalized, RX_FLOW_KEYWORDS):
        state.topic = "prescription_help"
        state.answers.setdefault("concern", "Thắc mắc về đơn thuốc và quy trình nhận thuốc")
        return IntakeTurnResponse(
            outcome="INFO",
            code="INFO_RX_FLOW",
            message=(
                "Mọi đơn đặt thuốc đều cần đơn bác sĩ hoặc phiếu tư vấn đã được dược sĩ duyệt. "
                "Thuốc kê đơn cần đơn bác sĩ còn hạn 5 ngày và chỉ giữ để nhận, trả tiền tại nhà thuốc. "
                "Thuốc không kê đơn sau khi được duyệt có thể chọn giao tận nơi."
            ),
            choices=[
                IntakeChoice(id="start_intake", label="Lập tóm tắt cho dược sĩ"),
                IntakeChoice(id="handoff_now", label="Xem trước tóm tắt & gặp dược sĩ"),
            ],
            state=state,
        )

    if normalized and _matches_any(normalized, CABINET_KEYWORDS):
        state.topic = "cabinet_overlap"
        state.answers.setdefault("concern", "Kiểm tra tủ thuốc, dị ứng hoặc lịch nhắc")
        return IntakeTurnResponse(
            outcome="INFO",
            code="INFO_CABINET_OVERLAP",
            message=(
                "Mục Tủ thuốc hỗ trợ theo dõi số lượng còn lại, hạn dùng và cảnh báo trùng hoạt chất. "
                "Lịch nhắc uống chỉ được tạo sau khi bạn xác nhận thông tin từ đơn đã duyệt. "
                "Khi đi nước ngoài, hãy hỏi bác sĩ/dược sĩ trước khi tự đổi giờ uống."
            ),
            choices=[
                IntakeChoice(id="start_intake", label="Lập tóm tắt cho dược sĩ"),
                IntakeChoice(id="handoff_now", label="Xem trước tóm tắt & gặp dược sĩ"),
            ],
            state=state,
        )

    # 5. Đầu vào tự do khác: ghi nhận ngắn và hỏi tiếp theo luồng Ada hoặc chuyển dược sĩ
    if not raw_message and not choice:
        return _ask_main_concern(state)

    # Nếu đang dở kịch bản thu thập, gắn ghi chú và dẫn tiếp bước kế tiếp
    if state.topic == "symptom_intake" or "concern" in state.answers:
        state.answers.setdefault("note", raw_message[:240])
        if "duration" not in state.answers:
            return _ask_duration(state)
        if "current_meds" not in state.answers:
            return _ask_current_meds(state)
        return _ask_red_flag_check(state)

    # Ngoài phạm vi: không suy đoán, luôn giữ lối chuyển nhân viên
    state.answers.setdefault("note", raw_message[:240])
    return IntakeTurnResponse(
        outcome="HANDOFF",
        code="OUT_OF_SCOPE_HANDOFF",
        message=(
            "Mình chưa thể tự giải đáp câu hỏi này trong phạm vi hướng dẫn đã duyệt. "
            "Bạn có thể trả lời nhanh vài câu để lập tóm tắt hoặc chuyển thẳng tới dược sĩ hỗ trợ."
        ),
        choices=[
            IntakeChoice(id="start_intake", label="Trả lời nhanh để lập tóm tắt"),
            IntakeChoice(id="handoff_now", label="Xem trước tóm tắt & gặp dược sĩ"),
        ],
        state=state,
        summary=_build_summary(state),
        handoff_recommended=True,
        handoff_reason="OUT_OF_SCOPE",
    )
