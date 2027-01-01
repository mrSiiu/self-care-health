"""Điểm cuối đọc ảnh đơn cho backend. Phần đọc và ghép bảng nằm ở doc_don.py và ghep_don.py."""

from __future__ import annotations

import io
import logging
import threading
import time
import warnings
from contextlib import asynccontextmanager

import numpy as np
from fastapi import APIRouter, FastAPI, HTTPException, UploadFile
from PIL import Image, ImageOps

from app import doc_don
from app.doc_don import AnhHong, ChuaSanSang
from app.don_thuoc.chuyen_doi import KetQuaDocDon, doi_ket_qua
from app.ghep_don import thanh_ket_qua

logger = logging.getLogger("uvicorn.error")

DUNG_LUONG_TOI_DA = 5 * 1024 * 1024  # bằng giới hạn tải ảnh của backend
SO_DIEM_ANH_TOI_DA = 50_000_000
# Backend bỏ cuộc sau 30 giây, nên không để yêu cầu xếp hàng quá lâu.
CHO_TOI_DA_GIAY = 10


def mo_anh(du_lieu: bytes) -> Image.Image:
    """Mở ảnh và xoay theo EXIF, giống cách trình duyệt hiển thị."""
    if not 0 < len(du_lieu) <= DUNG_LUONG_TOI_DA:
        raise AnhHong
    try:
        with warnings.catch_warnings():
            # Giới hạn điểm ảnh được kiểm tra ngay bên dưới, trước khi giải nén.
            warnings.simplefilter("ignore", Image.DecompressionBombWarning)
            anh = Image.open(io.BytesIO(du_lieu), formats=("JPEG", "PNG"))
        if anh.width * anh.height > SO_DIEM_ANH_TOI_DA:
            raise AnhHong
        anh = ImageOps.exif_transpose(anh)
        if anh.has_transparency_data:
            anh = anh.convert("RGBA")
            anh = Image.alpha_composite(Image.new("RGBA", anh.size, "white"), anh)
        return anh.convert("RGB")
    except Exception:
        raise AnhHong from None


def nap_mo_hinh() -> None:
    try:
        doc_don._nap()
    except ChuaSanSang:
        raise
    except Exception as loi:
        raise ChuaSanSang(f"Không nạp được mô hình ({type(loi).__name__})") from None


def lam_nong() -> None:
    """Nạp mô hình và chạy thử một lượt trên ảnh trống, để lần đọc đầu không chậm hơn các lần sau."""
    bat_dau = time.monotonic()
    try:
        with doc_don._khoa:
            nap_mo_hinh()
            doc_don._cac_dong(Image.new("RGB", (1200, 1600), "white"))
            doc_don._doc_dong(np.full((32, 320), 255, np.uint8))
    except Exception as loi:
        logger.warning("Chưa đọc được đơn thuốc: %s", loi if isinstance(loi, ChuaSanSang) else type(loi).__name__)
    else:
        logger.info("Mô hình đọc đơn sẵn sàng sau %.1f giây", time.monotonic() - bat_dau)


_luot_doc = threading.Lock()


def doc_don_thuoc(du_lieu: bytes) -> KetQuaDocDon:
    """Xử lý từng ảnh một. Ảnh chỉ nằm trong bộ nhớ của yêu cầu."""
    if not _luot_doc.acquire(timeout=CHO_TOI_DA_GIAY):
        raise ChuaSanSang("Đang đọc ảnh khác")
    try:
        anh = mo_anh(du_lieu)
        goc = anh.size
        with doc_don._khoa:
            nap_mo_hinh()
            cac_mau, da_doi_co = doc_don._cac_dong(anh)
        cac_thuoc, canh_bao, _ = thanh_ket_qua(cac_mau, doc_don.NGUONG)
        return doi_ket_qua(cac_thuoc, canh_bao, cac_mau, (goc[0] / da_doi_co[0], goc[1] / da_doi_co[1]))
    finally:
        _luot_doc.release()


@asynccontextmanager
async def nap_khi_khoi_dong(_: FastAPI):
    # Nạp ở luồng riêng để /health và hỏi đáp dùng được ngay.
    threading.Thread(target=lam_nong, name="nap-mo-hinh", daemon=True).start()
    yield


router = APIRouter()


@router.post("/internal/v1/prescriptions/read", response_model=KetQuaDocDon)
def doc_anh_don(file: UploadFile) -> KetQuaDocDon:
    try:
        return doc_don_thuoc(file.file.read(DUNG_LUONG_TOI_DA + 1))
    except AnhHong:
        raise HTTPException(422, "Ảnh không đọc được.") from None
    except ChuaSanSang as loi:
        logger.warning("Không đọc đơn thuốc: %s", loi)
        raise HTTPException(503, "Dịch vụ đọc đơn chưa sẵn sàng.") from None
    except Exception as loi:
        # Nội dung lỗi có thể chứa tên thuốc, nên chỉ ghi loại lỗi.
        logger.error("Lỗi khi đọc đơn thuốc: %s", type(loi).__name__)
        raise HTTPException(500, "Không đọc được đơn thuốc.") from None
