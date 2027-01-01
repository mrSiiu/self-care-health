"""Tách số lượng, liều và ngày từ chữ đã đọc.

Chỉ nhận nội dung khớp trọn mẫu. Còn một phần không hiểu được thì trả null để người dùng tự điền,
không sửa lỗi chính tả và không suy ra giá trị mà đơn không ghi.
"""

from __future__ import annotations

import re
import unicodedata
from datetime import date
from typing import NamedTuple

DON_VI = r"(?:viên|ống|gói|lọ|chai|tuýp|tube|hộp|vỉ|bình|miếng|nang|giọt|ml|bút|túi|cái)"
BUOI = r"(?:sáng|trưa|chiều|tối)"
# 1 | 0,5 | 1/2 | 1 1/2. Số lẻ giữ nguyên văn, không đổi sang thập phân.
SO = r"(?:\d{1,2}\s+\d/\d|\d/\d|\d{1,2}(?:[.,]\d{1,2})?)"
HET_TU = r"(?!\w)"

# Dấu ngăn nhận như ghep_don ("SL-24 Viên"), nhưng phải khớp trọn mẩu chữ: "SL: 7,5" không được thành 7.
MAU_SO_LUONG = re.compile(rf"(?:sl|số\s+lượng|x)\s*[:.;-]?\s*(\d{{1,4}})\s*(?:{DON_VI})?\s*\.?", re.I)
CO_NHAN_SO_LUONG = re.compile(r"(?:sl|số\s+lượng|x)\s*[:.;-]?\s*\d", re.I)
MAU_BUOI = re.compile(rf"(?<!\w)({BUOI})\s*:?\s*({SO}\s*{DON_VI}){HET_TU}", re.I)
MAU_MOI_LAN = re.compile(rf"(?<!\w)(?:mỗi\s+lần|lần)\s*(?:uống|dùng)?\s*:?\s*({SO}\s*{DON_VI}){HET_TU}", re.I)
MAU_SO_LAN = re.compile(
    r"(?<!\w)(?:(?:mỗi\s+)?ngày\s*(?:uống|dùng)?\s*:?\s*(\d{1,2})\s*lần|(\d{1,2})\s*lần\s*/\s*ngày)(?!\w)", re.I
)
MAU_SO_NGAY = re.compile(r"(?<!\w)(?:trong|uống|dùng|x)\s*:?\s*(\d{1,3})\s*ngày(?!\w)", re.I)
MAU_NGAY_KE = re.compile(
    r"ngày\s*(\d{1,2})\s*(?:/|-|tháng)\s*(\d{1,2})\s*(?:/|-|năm)\s*(\d{4})\s*\.?", re.I
)

# Nhãn in sẵn trên đơn. Phải có dấu hai chấm để không nhầm với "cách ngày dùng".
MAU_NHAN = re.compile(r"(?<!\w)cách\s+dùng\s*:", re.I)

# Chữ được phép còn lại sau khi tách liều. Chữ khác có thể đổi ý nghĩa liều ("cách ngày", "khi đau")
# hoặc do mô hình bịa, nên gặp là bỏ cả phần liều.
CHU_DI_KEM = frozenset(
    "ghi chú uống dùng ngậm nhai sau trước trong khi bữa ăn no đói ngủ đi với nước".split()
)


class Lieu(NamedTuple):
    lieu_moi_lan: str | None = None
    so_lan_ngay: int | None = None
    so_ngay: int | None = None


KHONG_RO = Lieu()


def _chuan(chu: str) -> str:
    return " ".join(unicodedata.normalize("NFC", chu).split())


def _trong_khoang(so: int, nho_nhat: int, lon_nhat: int) -> int | None:
    return so if nho_nhat <= so <= lon_nhat else None


def co_nhan_so_luong(chu: str) -> bool:
    return bool(CO_NHAN_SO_LUONG.match(_chuan(chu)))


def tach_so_luong(chu: str | None) -> int | None:
    khop = MAU_SO_LUONG.fullmatch(_chuan(chu or ""))
    return _trong_khoang(int(khop[1]), 1, 9999) if khop else None


def _lieu_hop_le(lieu: str) -> bool:
    so = re.match(SO, lieu)[0]
    if "/" in so:
        tu, mau = so.split()[-1].split("/")
        return 0 < int(tu) < int(mau)
    return float(so.replace(",", ".")) > 0


def tach_lieu(cach_dung: str | None) -> Lieu:
    chu = _chuan(cach_dung or "")
    con_lai = MAU_NHAN.sub(" ", chu)
    nhom = {}
    for ten, mau in (("buoi", MAU_BUOI), ("so_lan", MAU_SO_LAN), ("moi_lan", MAU_MOI_LAN), ("so_ngay", MAU_SO_NGAY)):
        nhom[ten] = list(mau.finditer(con_lai))
        con_lai = mau.sub(" | ", con_lai)
    if any(tu not in CHU_DI_KEM for tu in re.findall(r"[^\s|:;,.()\-]+", con_lai.lower())):
        return KHONG_RO
    if any(len(nhom[ten]) > 1 for ten in ("so_lan", "moi_lan", "so_ngay")):
        return KHONG_RO

    cac_buoi = [khop[1].lower() for khop in nhom["buoi"]]
    cac_lieu = [khop[2] for khop in nhom["buoi"]] + [khop[1] for khop in nhom["moi_lan"]]
    if len(set(cac_buoi)) != len(cac_buoi) or not all(map(_lieu_hop_le, cac_lieu)):
        return KHONG_RO

    so_lan = len(cac_buoi) or None
    if nhom["so_lan"]:
        ghi_ro = _trong_khoang(int(nhom["so_lan"][0][1] or nhom["so_lan"][0][2]), 1, 24)
        if ghi_ro is None or (so_lan and so_lan != ghi_ro):
            return KHONG_RO
        so_lan = ghi_ro
    so_ngay = _trong_khoang(int(nhom["so_ngay"][0][1]), 1, 365) if nhom["so_ngay"] else None
    giong_nhau = len({re.sub(r"\s+", "", lieu).lower() for lieu in cac_lieu}) == 1
    return Lieu(cac_lieu[0] if giong_nhau else None, so_lan, so_ngay)


def tach_ngay_ke(chu: str | None) -> date | None:
    khop = MAU_NGAY_KE.fullmatch(_chuan(chu or ""))
    if not khop:
        return None
    try:
        return date(int(khop[3]), int(khop[2]), int(khop[1]))
    except ValueError:
        return None
