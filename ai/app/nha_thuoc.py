"""Dịch vụ AI của Trạm Thuốc Xa Nhà. Hiện chỉ có địa chỉ kiểm tra sức khỏe, chưa có mô hình.

  uvicorn app.nha_thuoc:app --host 0.0.0.0 --port 8000

Tách khỏi app/main.py (dự đoán bệnh của thiết kế cũ), vì luật L3 không cho AI chẩn đoán.
"""
from fastapi import FastAPI

app = FastAPI(title="Trạm Thuốc Xa Nhà - dịch vụ AI", version="0.1.0")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "UP"}
