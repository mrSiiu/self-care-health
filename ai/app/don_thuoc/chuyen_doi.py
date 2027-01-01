"""Đổi kết quả của doc_don.py/ghep_don.py sang dữ liệu backend nhận (PrescriptionReaderClient.java).

Quy ước tô vàng: backend bỏ qua can_kiem_tra và chỉ đánh dấu "cần kiểm tra" khi tin_cay < 0,98.
Vì vậy dòng có can_xem_lai = true luôn được gửi tin_cay không quá 0,979, kể cả khi chữ đọc rất rõ
nhưng luật ghép thấy bất thường (thiếu số lượng, số lượng không chia hết, không rõ buổi...).
Khi ghep_don có cảnh báo cho cả đơn (có thể sót thuốc, số thuốc khác dòng "Cộng khoản", chữ viết tay
bên cạnh), mọi dòng của đơn đều bị hạ như vậy, vì hợp đồng không có chỗ riêng cho cảnh báo.
Do đó tin_cay gửi đi là mức cần kiểm tra của dòng, không thuần là xác suất đọc đúng.
"""

from __future__ import annotations

import math
import re
from datetime import date
from statistics import median
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from app.doc_don import NGUONG, PHIEN_BAN
from app.don_thuoc.lieu import Lieu, co_nhan_so_luong, tach_lieu, tach_ngay_ke, tach_so_luong
from app.ghep_don import COT

SO_DONG_TOI_DA = 50
SO_LUONG_TOI_DA = 9999
TIN_CAY_CAN_XEM_LAI = 0.979
# Ảnh nằm ngang hoặc ngược vẫn có thể cho ra "thuốc" vô nghĩa. Quá nửa số mẩu chữ không đọc được thì bỏ
# cả đơn. Đo trên val: ảnh xoay có trung vị tin cậy dưới 0,04, ảnh thẳng trên 0,97.
TIN_CAY_TRUNG_VI_TOI_THIEU = 0.5
# "1) TÊN THUỐC": số thứ tự in trên đơn, không thuộc tên thuốc.
SO_THU_TU = re.compile(r"^\d{1,2}\s*[.)]\s*(?=\D)")


class DongThuoc(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")

    ten_ai_doc: str | None = Field(max_length=255)
    so_luong_ke: int | None = Field(ge=1, le=SO_LUONG_TOI_DA)
    cach_dung_goc: str | None = Field(max_length=500)
    lieu_moi_lan: str | None = Field(max_length=60)
    so_lan_ngay: int | None = Field(ge=1, le=24)
    so_ngay: int | None = Field(ge=1, le=365)
    tin_cay: float = Field(ge=0, le=1)
    can_kiem_tra: bool
    khung_chu: list[Annotated[int, Field(ge=0)]] = Field(min_length=4, max_length=4)


class KetQuaDocDon(BaseModel):
    """items rỗng nghĩa là không thấy dòng thuốc. Backend báo KHONG_DOC_DUOC để khách nhập tay."""

    model_config = ConfigDict(strict=True, extra="forbid")

    phien_ban_mo_hinh: str = Field(default=PHIEN_BAN, min_length=1, max_length=40)
    ngay_ke: date | None
    items: list[DongThuoc] = Field(max_length=SO_DONG_TOI_DA)


def _lieu(thuoc: dict) -> Lieu:
    """Chỉ điền liều khi câu cách dùng hiểu được trọn vẹn và khớp số buổi ghep_don tìm thấy."""
    lieu = tach_lieu(thuoc["cach_dung"])
    if lieu.lieu_moi_lan is None or lieu.so_lan_ngay is None:
        return Lieu(so_ngay=lieu.so_ngay)
    cac_buoi = [thuoc[cot] for cot in COT.values() if thuoc[cot]]
    if cac_buoi and (len(cac_buoi) != lieu.so_lan_ngay or len(set(cac_buoi)) != 1):
        return Lieu()
    return lieu


def _so_luong(thuoc: dict, cac_mau: list[dict]) -> int | None:
    """Giữ số ghep_don tìm được khi mẩu "SL: ..." khớp trọn mẫu, không thì để trống."""
    so = thuoc["so_luong_ke"]
    cac_nhan = [mau["chu"] for mau in cac_mau if mau["vung"] in thuoc["vung"] and co_nhan_so_luong(mau["chu"])]
    if so is None or so > SO_LUONG_TOI_DA or any(tach_so_luong(chu) != so for chu in cac_nhan):
        return None
    # Nhiều số lượng khác nhau trong một thuốc: không chọn hộ.
    return None if any(ly_do.startswith("Nhiều số lượng") for ly_do in thuoc["ly_do"]) else so


def _khung(vung: list[list[int]], ty_le: tuple[float, float]) -> list[int]:
    """Khung bao mọi mẩu chữ của thuốc, đổi về tọa độ ảnh gốc (đã xoay theo EXIF)."""
    x, y = ty_le
    return [
        max(0, math.floor(min(v[0] for v in vung) * x)), max(0, math.floor(min(v[1] for v in vung) * y)),
        max(0, math.ceil(max(v[2] for v in vung) * x)), max(0, math.ceil(max(v[3] for v in vung) * y)),
    ]


def doi_dong(
    thuoc: dict, cac_mau: list[dict], ty_le: tuple[float, float], ca_don_can_xem: bool = False
) -> DongThuoc:
    ten = SO_THU_TU.sub("", thuoc["ten_ai_doc"]).strip() or None
    cach_dung = thuoc["cach_dung"] or None
    so_luong = _so_luong(thuoc, cac_mau)
    lieu = _lieu(thuoc)
    tin_cay = float(thuoc["tin_cay"])
    if ca_don_can_xem or thuoc["can_xem_lai"] or ten is None or so_luong is None:
        tin_cay = min(tin_cay, TIN_CAY_CAN_XEM_LAI)
    return DongThuoc(
        ten_ai_doc=ten,
        so_luong_ke=so_luong,
        cach_dung_goc=cach_dung if cach_dung and len(cach_dung) <= 500 else None,
        lieu_moi_lan=lieu.lieu_moi_lan,
        so_lan_ngay=lieu.so_lan_ngay,
        so_ngay=lieu.so_ngay,
        tin_cay=tin_cay,
        can_kiem_tra=tin_cay < NGUONG,
        khung_chu=_khung(thuoc["vung"], ty_le),
    )


def tim_ngay_ke(cac_mau: list[dict]) -> date | None:
    """Ngày kê không có chỗ đánh dấu cần kiểm tra, nên chưa chắc hoặc có nhiều ngày thì để trống."""
    cac_ngay = {ngay: mau["tin"] for mau in cac_mau if (ngay := tach_ngay_ke(mau["chu"]))}
    if len(cac_ngay) != 1:
        return None
    (ngay, tin), = cac_ngay.items()
    return ngay if tin >= NGUONG else None


def doc_duoc_chu(cac_mau: list[dict]) -> bool:
    return bool(cac_mau) and median(mau["tin"] for mau in cac_mau) >= TIN_CAY_TRUNG_VI_TOI_THIEU


def doi_ket_qua(
    cac_thuoc: list[dict], canh_bao: list[str], cac_mau: list[dict], ty_le: tuple[float, float]
) -> KetQuaDocDon:
    if not doc_duoc_chu(cac_mau):
        return KetQuaDocDon(ngay_ke=None, items=[])
    # Cắt bớt sẽ làm mất thuốc mà không ai biết, nên quá giới hạn thì coi như không đọc được.
    if len(cac_thuoc) > SO_DONG_TOI_DA:
        cac_thuoc = []
    return KetQuaDocDon(
        ngay_ke=tim_ngay_ke(cac_mau),
        items=[doi_dong(thuoc, cac_mau, ty_le, bool(canh_bao)) for thuoc in cac_thuoc],
    )
