"""Luật ghép của mô hình cũ, lớp chuyển đổi và điểm cuối. Mô hình giả, không cần .pth, torch hay RapidOCR."""

import io
import logging
import threading

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app import doc_don
from app.don_thuoc import dich_vu as dv
from app.don_thuoc.chuyen_doi import doi_ket_qua
from app.ghep_don import gon, thanh_ket_qua
from app.nha_thuoc import app

DUONG_DAN = "/internal/v1/prescriptions/read"
NGUONG = doc_don.NGUONG


def dong(chu, x, y, tin=1.0):
    return dict(chu=chu, tin=tin, x=x, phai=x + 12 * len(chu), y=y, h=30, vung=[x, y, x + 12 * len(chu), y + 30])


def don(sl="SL: 60 Viên", dung="Uống: SÁNG 1 Viên CHIều 1 Viên", tin=1.0, ten="1) MẪU A 5mg"):
    return [dong(ten, 100, 100), dong(sl, 900, 100, tin), dong(dung, 130, 150), dong("Cộng khoản: 1 khoản", 100, 250)]


def doi(cac_mau, ty_le=(1, 1)):
    cac_thuoc, canh_bao, _ = thanh_ket_qua(cac_mau, NGUONG)
    return doi_ket_qua(cac_thuoc, canh_bao, cac_mau, ty_le)


def anh_bytes(dinh_dang="JPEG", kich_thuoc=(60, 40), **luu):
    ra = io.BytesIO()
    Image.new("RGB", kich_thuoc, "white").save(ra, dinh_dang, **luu)
    return ra.getvalue()


@pytest.fixture
def mo_hinh_gia(monkeypatch):
    """Thay bước tìm và đọc dòng bằng các mẩu chữ cho trước. Ảnh được coi là đã phóng to gấp đôi."""

    def dat(cac_mau):
        monkeypatch.setattr(doc_don, "_nap", lambda: None)
        monkeypatch.setattr(doc_don, "_cac_dong", lambda anh: (cac_mau, (anh.width * 2, anh.height * 2)))

    return dat


def goi(du_lieu=None, ten="file"):
    tep = anh_bytes() if du_lieu is None else du_lieu
    return TestClient(app).post(DUONG_DAN, files={ten: ("prescription.jpg", tep, "image/jpeg")})


# Luật ghép mang từ mã cũ (ghep_don.py)

def test_ghep_doc_ro():
    (t,), cb, _ = thanh_ket_qua(don(), NGUONG)
    assert (t["so_luong_ke"], t["lieu_sang"], t["lieu_trua"], t["lieu_chieu"], t["lieu_toi"]) == (60, 1, 0, 1, 0)
    assert not t["can_xem_lai"] and not cb


def test_ghep_nua_vien():
    assert thanh_ket_qua(don("SL: 15 viên", "Uống: Sáng 1/2 viên"), NGUONG)[0][0]["lieu_sang"] == .5


def test_ghep_bao_thieu_thuoc():
    d = don()[:3] + [dong("Cộng khoản: 2 khoản", 100, 250)]
    assert any("cộng khoản 2" in x for x in thanh_ket_qua(d, NGUONG)[1])


def test_ghep_gon_chi_doi_kieu_chu():
    assert gon("Uống: SÁNG 2 Viên  CHIều 1 Viên TốI 1/2 viên") == "Uống: sáng 2 Viên chiều 1 Viên tối 1/2 viên"


def test_ghep_ghi_chu_uong_duoi_moi_thuoc():
    """Thuốc cuối từng bị mất cách dùng vì "Ghi chú" bị hiểu là hết danh sách."""
    d = [dong("1) MẪU A 5mg", 100, 100), dong("SL: 60 Viên", 900, 98), dong("Ghi chú Uống:", 90, 140, .5),
         dong("Sáng 1 Viên", 400, 139), dong("Chiều 1 Viên", 700, 136), dong("2) MẪU B 10mg", 100, 180),
         dong("SL: 30 Viên", 900, 178), dong("Ghi chú Uống:", 90, 220, .5), dong("Tối 1 Viên", 900, 215),
         dong("Cộng khoản: 2 khoản", 90, 260)]
    a, b = doi(d).items
    assert (a.cach_dung_goc, a.lieu_moi_lan, a.so_lan_ngay) == ("sáng 1 Viên chiều 1 Viên", "1 Viên", 2)
    assert (b.cach_dung_goc, b.lieu_moi_lan, b.so_lan_ngay) == ("tối 1 Viên", "1 Viên", 1)


def test_ghep_ghi_chu_cuoi_don_khong_dinh_vao_thuoc():
    d = don()[:3] + [dong("Ghi chú", 100, 300), dong("uống nhiều nước", 100, 340)]
    assert "nước" not in doi(d).items[0].cach_dung_goc


# Chuyển đổi sang hợp đồng backend

def test_doi_day_du():
    assert doi(don()).items[0].model_dump() == {
        "ten_ai_doc": "MẪU A 5mg", "so_luong_ke": 60, "cach_dung_goc": "Uống: sáng 1 Viên chiều 1 Viên",
        "lieu_moi_lan": "1 Viên", "so_lan_ngay": 2, "so_ngay": None, "tin_cay": 1.0, "can_kiem_tra": False,
        "khung_chu": [100, 100, 1032, 180],
    }


def test_khung_theo_toa_do_anh_goc():
    assert doi(don(), (0.5, 0.25)).items[0].khung_chu == [50, 25, 516, 45]


@pytest.mark.parametrize("dung, lieu", [
    ("Uống: Sáng 1/2 viên Tối 1/2 viên", ("1/2 viên", 2)),
    ("Uống: Sáng 2 viên Chiều 1 viên", (None, None)),
    ("Uống: Sáng 1 viên Chiều", (None, None)),
    ("Uống theo chỉ dẫn", (None, None)),
    ("Uống sáng 1 viên khi đau", (None, None)),
    ("Cách ngày uống sáng 1 viên", (None, None)),
])
def test_lieu(dung, lieu):
    muc = doi(don(dung=dung)).items[0]
    assert (muc.lieu_moi_lan, muc.so_lan_ngay) == lieu
    assert muc.cach_dung_goc == gon(dung)


def test_so_ngay_chi_khi_don_ghi_ro():
    assert doi(don()).items[0].so_ngay is None  # 60 viên, ngày 2 viên: không tự tính thành 30
    assert doi(don(dung="Uống: Sáng 1 viên trong 7 ngày")).items[0].so_ngay == 7


@pytest.mark.parametrize("sl, so", [
    ("SL-24 Viên", 24), ("SL:24 viên", 24), ("SL: 7,5 Viên", None), ("SL: 1/2 Viên", None), ("SL: 1.000 Viên", None),
    ("SL: 99999999999 Viên", None), ("SL: 0 Viên", None), ("SL:", None),
])
def test_so_luong(sl, so):
    muc = doi(don(sl)).items[0]
    assert muc.so_luong_ke == so
    assert so or muc.can_kiem_tra


def test_nhieu_so_luong_thi_khong_chon_ho():
    muc = doi(don() + [dong("SL: 30 Viên", 900, 130)]).items[0]
    assert muc.so_luong_ke is None and muc.can_kiem_tra


def test_can_xem_lai_luon_duoi_nguong_to_vang():
    # Chữ đọc rất rõ nhưng 61 viên không chia hết cho 2 viên mỗi ngày.
    muc = doi(don("SL: 61 Viên")).items[0]
    assert (muc.so_luong_ke, muc.tin_cay, muc.can_kiem_tra) == (61, 0.979, True)
    # ghep_don làm tròn 0,9797 thành 0,98, không được để dòng này thoát nhãn.
    assert doi(don(tin=0.9797)).items[0].tin_cay == 0.979
    assert doi(don(tin=0.5)).items[0].tin_cay == 0.5
    assert not doi(don(tin=0.98)).items[0].can_kiem_tra


def don_nhieu_thuoc(*so_thu_tu, cong_khoan=None):
    d = []
    for i, so in enumerate(so_thu_tu):
        y = 100 + 100 * i
        d += [dong(f"{so}) MẪU {so} 5mg", 100, y), dong("SL: 20 Viên", 900, y), dong("Sáng 1 Viên", 400, y + 50)]
    cuoi = dong(f"Cộng khoản: {cong_khoan or len(so_thu_tu)} khoản", 100, 100 + 100 * len(so_thu_tu))
    return [*d, cuoi]


@pytest.mark.parametrize("cac_mau", [don_nhieu_thuoc(1, 2, 4), don_nhieu_thuoc(1, 2, 3, cong_khoan=4)],
                         ids=["so-1-2-4", "cong-khoan-4"])
def test_co_the_sot_thuoc_thi_to_vang_ca_don(cac_mau):
    cac_dong = doi(cac_mau).items
    assert [d.so_luong_ke for d in cac_dong] == [20, 20, 20]
    assert all(d.tin_cay == 0.979 and d.can_kiem_tra for d in cac_dong)


def test_du_so_thu_tu_thi_khong_to_vang():
    assert not any(d.can_kiem_tra for d in doi(don_nhieu_thuoc(1, 2, 3)).items)


def test_anh_xoay_khong_tra_thuoc_rac():
    # Ảnh ngược: mẩu chữ vô nghĩa vẫn khớp luật tên thuốc và số lượng.
    rac = [dong("8g'0 DINOOS 5mg", 100, 100, .03), dong("89 Viên", 900, 100, .05), dong("Ngày 04/01/2022", 700, 400, 1.0)]
    assert thanh_ket_qua(rac, NGUONG)[0]
    ket_qua = doi(rac)
    assert ket_qua.items == [] and ket_qua.ngay_ke is None
    assert doi([]).items == []


def test_ten_trong_thi_null():
    muc = doi(don(ten="1) (")).items[0]
    assert muc.ten_ai_doc == "("
    assert doi(don(ten="2,4 MẪU 5mg")).items[0].ten_ai_doc == "2,4 MẪU 5mg"


def test_ngay_ke():
    ngay = dong("Ngày 04 / 01 / 2022", 700, 400)
    assert doi(don() + [ngay]).ngay_ke.isoformat() == "2022-01-04"
    assert doi(don() + [{**ngay, "tin": .97}]).ngay_ke is None
    assert doi(don() + [ngay, dong("Ngày 05/01/2022", 700, 500)]).ngay_ke is None
    assert doi(don()).ngay_ke is None


# Điểm cuối

def test_tra_dung_dinh_dang_backend_can(mo_hinh_gia):
    mo_hinh_gia(don() + [dong("Ngày 04/01/2022", 700, 400)])
    res = goi()
    assert res.status_code == 200
    assert res.json() == {
        "phien_ban_mo_hinh": "vietocr_don_thuoc_v2+luat2", "ngay_ke": "2022-01-04",
        "items": [{"ten_ai_doc": "MẪU A 5mg", "so_luong_ke": 60, "cach_dung_goc": "Uống: sáng 1 Viên chiều 1 Viên",
                   "lieu_moi_lan": "1 Viên", "so_lan_ngay": 2, "so_ngay": None, "tin_cay": 1.0,
                   "can_kiem_tra": False, "khung_chu": [50, 50, 516, 90]}],
    }


@pytest.mark.parametrize("so_dong, con_lai", [(0, 0), (50, 50), (51, 0)])
def test_so_dong(mo_hinh_gia, so_dong, con_lai):
    mo_hinh_gia([dong(f"{i % 99 + 1}) MẪU 5mg", 100, 100 + 60 * i) for i in range(so_dong)])
    res = goi()
    assert res.status_code == 200 and len(res.json()["items"]) == con_lai


@pytest.mark.parametrize("du_lieu", [
    b"", b"khong phai anh", b"\xff\xd8\xff\x01\x02\x03", anh_bytes()[:300], anh_bytes("PNG")[:60], anh_bytes("BMP"),
    anh_bytes() + b"0" * dv.DUNG_LUONG_TOI_DA,
], ids=["rong", "chu", "jpeg-gia", "jpeg-cut", "png-cut", "bmp", "qua-5MB"])
def test_anh_hong_tra_422(mo_hinh_gia, du_lieu):
    mo_hinh_gia([])
    assert goi(du_lieu).status_code == 422


def test_qua_nhieu_diem_anh_tra_422(mo_hinh_gia, monkeypatch):
    mo_hinh_gia([])
    monkeypatch.setattr(dv, "SO_DIEM_ANH_TOI_DA", 100)
    assert goi().status_code == 422


def test_thieu_truong_file_tra_422():
    assert goi(ten="anh").status_code == 422


def test_xoay_anh_theo_exif():
    exif = Image.Exif()
    exif[0x0112] = 6
    assert dv.mo_anh(anh_bytes(kich_thuoc=(60, 40), exif=exif)).size == (40, 60)


def test_nen_trong_suot_thanh_trang():
    ra = io.BytesIO()
    Image.new("RGBA", (5, 5), (0, 0, 0, 0)).save(ra, "PNG")
    assert dv.mo_anh(ra.getvalue()).getpixel((0, 0)) == (255, 255, 255)


@pytest.mark.parametrize("noi_dung", [None, b"khong phai mo hinh"], ids=["thieu", "hong"])
def test_khong_co_mo_hinh_tra_503_va_hoi_dap_van_chay(monkeypatch, tmp_path, noi_dung):
    tep = tmp_path / "mo_hinh.pth"
    if noi_dung:
        tep.write_bytes(noi_dung)
    monkeypatch.setattr(doc_don, "TEP", str(tep))
    monkeypatch.setattr(doc_don, "_m", {})
    with TestClient(app) as client:  # chạy cả bước nạp lúc khởi động
        assert client.get("/health").json() == {"status": "UP"}
        assert client.post("/internal/v1/intake/turn", json={}).json()["outcome"] == "ASK"
    assert goi().status_code == 503
    assert goi(b"hong").status_code == 422


def test_dang_ban_tra_503(mo_hinh_gia, monkeypatch):
    mo_hinh_gia([])
    monkeypatch.setattr(dv, "CHO_TOI_DA_GIAY", 0.05)
    with dv._luot_doc:
        ket_qua = []
        luong = threading.Thread(target=lambda: ket_qua.append(goi().status_code))
        luong.start()
        luong.join()
    assert ket_qua == [503]
    assert goi().status_code == 200


def test_loi_bat_ngo_khong_lo_noi_dung(monkeypatch, caplog):
    def hong(anh):
        raise RuntimeError("TEN THUOC BI MAT")

    monkeypatch.setattr(doc_don, "_nap", lambda: None)
    monkeypatch.setattr(doc_don, "_cac_dong", hong)
    with caplog.at_level(logging.DEBUG):
        res = goi()
    assert res.status_code == 500
    assert "BI MAT" not in res.text + caplog.text
    assert "RuntimeError" in caplog.text
