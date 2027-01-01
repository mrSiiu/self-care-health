from datetime import date

import pytest

from app.don_thuoc.lieu import KHONG_RO, Lieu, tach_lieu, tach_ngay_ke, tach_so_luong


@pytest.mark.parametrize("chu, so", [
    ("SL: 20 Viên", 20), ("SL: 30 viên", 30), ("Số lượng: 5 gói", 5), ("SL:08 Ống", 8), ("SL-24 Viên", 24), ("x 15", 15),
])
def test_so_luong_hop_le(chu, so):
    assert tach_so_luong(chu) == so


@pytest.mark.parametrize("chu", [
    None, "", "SL:", "SL: 0 Viên", "15", "SL: 1/2 Viên", "SL: 7,5 Viên", "SL: 1.000 Viên", "SL: 2O Viên",
    "SL: 20 Vien", "SL: 20 Viên 30", "SL: 20 Viên Thượng Thị", "20mg", "SL: 12345 Viên", "S1: 20 Viên",
])
def test_so_luong_khong_khop_thi_null(chu):
    assert tach_so_luong(chu) is None


@pytest.mark.parametrize("chu, lieu", [
    ("Uống sau khi ăn: Sáng 1 Viên Chiều 1 Viên", Lieu("1 Viên", 2)),
    ("Cách dùng: Uống: SÁNG 2 Viên TỐI 2 Viên", Lieu("2 Viên", 2)),
    ("Ghi chú Uống : Tối 1/2 Viên", Lieu("1/2 Viên", 1)),
    ("Uống: Sáng 1 1/2 viên", Lieu("1 1/2 viên", 1)),
    ("Uống: Sáng 0,5 viên, Trưa 0,5 viên, Tối 0,5 viên", Lieu("0,5 viên", 3)),
    ("Ngày uống 2 lần, mỗi lần 1 viên", Lieu("1 viên", 2)),
    ("Uống 3 lần/ngày, mỗi lần 5 ml, trong 7 ngày", Lieu("5 ml", 3, 7)),
    ("Ngày 2 lần, sáng 1 viên, tối 1 viên", Lieu("1 viên", 2)),
    ("Uống trước khi đi ngủ", Lieu()),
    # Liều khác nhau giữa các buổi: không chọn một con số thay cho cả ngày.
    ("Uống: Sáng 2 Viên Chiều 1 Viên", Lieu(None, 2)),
])
def test_lieu_hop_le(chu, lieu):
    assert tach_lieu(chu) == lieu


@pytest.mark.parametrize("chu", [
    None, "",
    "Uống: Thượng Thị Táng 1 Viên",         # chữ bịa do khoảng trống rộng
    "Uống: Thượng Thị Sáng 1 Viên",
    "Uống: Sáng 1 Vien",
    "Uống: Sáng l Viên",
    "Uống: Sáng 0 Viên",
    "Uống: Sáng 2/1 Viên",
    "Uống: Sáng 1 Viên Sáng 1 Viên",
    "Uống: Sáng 1 Viên Chiều",
    "Uống: Sáng 1 Viên 2 Viên",
    "Uống 2 ngày 1 lần",                     # không phải dùng trong 2 ngày
    "Cách ngày uống 1 lần/ngày, mỗi lần 1 viên",
    "Cách dùng: cách ngày uống sáng 1 viên",
    "Sáng 1 viên khi đau",
    "Mỗi 8 giờ uống 1 viên",
    "Ngày 3 lần, sáng 1 viên, tối 1 viên",   # tự mâu thuẫn
    "Ngày 25 lần, mỗi lần 1 viên",
    "Mỗi lần nửa viên",
])
def test_lieu_khong_ro_thi_null(chu):
    assert tach_lieu(chu) == KHONG_RO


def test_khong_tu_tinh_so_ngay():
    assert tach_lieu("Uống: Sáng 1 Viên").so_ngay is None
    assert tach_lieu("Uống: Sáng 1 Viên trong 400 ngày").so_ngay is None


@pytest.mark.parametrize("chu, ngay", [
    ("Ngày 04 / 01 / 2022", date(2022, 1, 4)), ("Ngày 26/06/2020", date(2020, 6, 26)),
    ("ngày 5 tháng 3 năm 2024", date(2024, 3, 5)),
    ("Ngày 31/02/2022", None), ("04/01/2022 21:47:50", None), ("Ngày hẹn tái khám: 08/06/2020", None),
    ("Ngày 04/01/22", None), (None, None),
])
def test_ngay_ke(chu, ngay):
    assert tach_ngay_ke(chu) == ngay
