"""Dịch vụ AI của Trạm Thuốc Xa Nhà.

Cung cấp kiểm tra sức khỏe (/health) và điểm cuối hỏi đáp thích ứng nội bộ
(/internal/v1/intake/turn) tuân thủ luật L3: không chẩn đoán, không gợi ý thuốc/liều,
chỉ thu thập thông tin, cung cấp hướng dẫn quy trình đã duyệt và chuyển tiếp dược sĩ.
Điểm cuối /internal/v1/prescriptions/read chép lại đơn thuốc từ ảnh để khách và dược sĩ kiểm tra.

  uvicorn app.nha_thuoc:app --host 0.0.0.0 --port 8000

Tách khỏi app/main.py (dự đoán bệnh của thiết kế cũ), vì luật L3 không cho AI chẩn đoán.
"""

from fastapi import FastAPI

from app.don_thuoc.dich_vu import nap_khi_khoi_dong, router as don_thuoc_router
from app.intake import IntakeTurnRequest, IntakeTurnResponse, process_intake_turn

app = FastAPI(title="Trạm Thuốc Xa Nhà - dịch vụ AI", version="0.3.0", lifespan=nap_khi_khoi_dong)
app.include_router(don_thuoc_router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "UP"}


@app.post("/internal/v1/intake/turn", response_model=IntakeTurnResponse)
def intake_turn(payload: IntakeTurnRequest) -> IntakeTurnResponse:
    return process_intake_turn(payload)
