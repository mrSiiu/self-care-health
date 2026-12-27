"""Lấy danh mục thuốc cấp phép lưu hành công khai từ Cục Quản lý Dược – Bộ Y tế (DAV)
và sinh tệp JSON + SQL idempotent để nạp vào PostgreSQL của Trạm Thuốc Xa Nhà.

Nguồn chính thức:
  https://dichvucong.dav.gov.vn/congbothuoc/index
  POST https://dichvucong.dav.gov.vn/api/services/app/soDangKy/GetAllPublicServerPaging

Lưu ý minh bạch dữ liệu:
  - Dữ liệu thật từ DAV: tenThuoc, soDangKy, dangBaoChe, dongGoi, hoatChatChinh, hamLuong,
    ngayCapSoDangKy, ngayHetHanSoDangKy, soQuyetDinh, congTySanXuat, nuocSanXuat.
  - DAV không công bố giá bán lẻ hay tồn kho từng nhà thuốc; trường `gia` trong SQL chỉ là
    giá tham chiếu mặc định khi cột đang NULL để kiểm thử cục bộ.
  - API GetAllPublicServerPaging không trả trực tiếp cờ kê đơn; script chỉ đặt `ke_don = false`
    cho hoạt chất đơn chất chắc chắn thuộc nhóm thông dụng không kê đơn trong danh sách kiểm soát,
    mọi trường hợp còn lại (kháng sinh, phối hợp, chưa chắc chắn...) mặc định `ke_don = true`.

Cách dùng:
  python data/dav/fetch_dav.py
  python data/dav/fetch_dav.py --from-json data/dav/dav-catalog.json
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import pathlib
import re
import time
import unicodedata
import urllib.request
from typing import Any

DAV_API_URL = "https://dichvucong.dav.gov.vn/api/services/app/soDangKy/GetAllPublicServerPaging"
DAV_PORTAL_URL = "https://dichvucong.dav.gov.vn/congbothuoc/index"

DEFAULT_DIR = pathlib.Path(__file__).resolve().parent
DEFAULT_JSON = DEFAULT_DIR / "dav-catalog.json"
DEFAULT_SQL = DEFAULT_DIR / "import-dav.sql"

# (từ khóa hoạt chất tìm trên DAV, tên hoạt chất chuẩn lưu bảng hoat_chat, cờ kê đơn bảo thủ, giá dev tham chiếu VND)
TARGETS: list[tuple[str, str, bool, int]] = [
    # Nhóm thông dụng không kê đơn (chỉ nhận đơn chất rõ ràng)
    ("Paracetamol", "Paracetamol", False, 25000),
    ("Cetirizine", "Cetirizine", False, 30000),
    ("Loratadine", "Loratadine", False, 28000),
    ("Ibuprofen", "Ibuprofen", False, 35000),
    ("Ascorbic acid", "Acid ascorbic (Vitamin C)", False, 38000),
    ("Natri clorid", "Natri clorid", False, 15000),
    ("Fexofenadine", "Fexofenadine", False, 42000),
    ("Loperamide", "Loperamide", False, 22000),
    # Nhóm kê đơn (mặc định bảo thủ ke_don = true)
    ("Amoxicillin", "Amoxicillin", True, 52000),
    ("Omeprazole", "Omeprazole", True, 56000),
    ("Esomeprazole", "Esomeprazole", True, 85000),
    ("Montelukast", "Montelukast", True, 180000),
    ("Salbutamol", "Salbutamol", True, 90000),
    ("Azithromycin", "Azithromycin", True, 78000),
    ("Cefuroxime", "Cefuroxime", True, 110000),
    ("Metformin", "Metformin", True, 48000),
    ("Amlodipine", "Amlodipine", True, 45000),
]

COMBO_MARKERS = (";", " + ", "+", " và ", " and ")
EXCLUDED_DOSAGE_WORDS = (
    "pha tiêm",
    "dung dịch tiêm",
    "dịch truyền",
    "truyền tĩnh mạch",
    "tiêm truyền",
    "tiêm bắp",
    "hỗn dịch tiêm",
    "injection",
    "infusion",
)


def slugify(value: str, max_len: int = 200) -> str:
    decomposed = unicodedata.normalize("NFD", value)
    ascii_text = "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")
    ascii_text = ascii_text.replace("đ", "d").replace("Đ", "D").lower()
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_text).strip("-")
    return slug[:max_len].strip("-") or "thuoc"


def clip(value: str | None, max_len: int) -> str:
    if not value:
        return ""
    cleaned = re.sub(r"\s+", " ", str(value)).strip()
    return cleaned[:max_len].strip()


def sql_str(value: str | None) -> str:
    if value is None or value == "":
        return "NULL"
    return "'" + value.replace("'", "''") + "'"


def is_single_ingredient(raw_active: str, keyword: str, dosage: str, strength: str, name: str) -> bool:
    if not raw_active or not strength:
        return False
    lowered = raw_active.lower()
    kw_lower = keyword.lower()
    # Khớp nguyên từ để tránh "omeprazole" khớp "esomeprazole", "loratadine" khớp "desloratadine"
    if not re.search(rf"(?<![a-z]){re.escape(kw_lower)}(?![a-z])", lowered):
        return False
    # Đặc biệt cho Natri clorid: chỉ nhận dung dịch/thuốc đơn chất natri clorid, tránh muối glucosamin
    if kw_lower == "natri clorid" and not (
        lowered.startswith("natri clorid") or lowered.startswith("sodium chloride") or "dung dịch" in dosage.lower()
    ):
        return False
    if kw_lower == "natri clorid" and "glucosamin" in lowered:
        return False
    # Loại các thuốc phối hợp (dấu ; + , hoặc hai hàm lượng dạng "5mg/50mg" trong tên)
    if any(marker in lowered for marker in COMBO_MARKERS):
        return False
    if "," in raw_active:
        return False
    if any(w in lowered for w in ("clavulan", "caffein", "codein", "pseudoephedrin", "sulbactam", "tazobactam", "losartan", "valsartan")):
        return False
    if len(raw_active) > 100:
        return False
    dosage_lower = dosage.lower()
    name_lower = name.lower()
    if any(w in dosage_lower for w in EXCLUDED_DOSAGE_WORDS) or any(w in name_lower for w in ("injection", "infusion")):
        return False
    return True


def query_dav(keyword: str, max_results: int = 20) -> list[dict[str, Any]]:
    payload = {
        "SoDangKyThuoc": {"HoatChatChinh": keyword},
        "maxResultCount": max_results,
        "skipCount": 0,
    }
    req = urllib.request.Request(
        DAV_API_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "Mozilla/5.0 (compatible; TramThuocXaNha-DataSync/1.0)",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    return data.get("result", {}).get("items", [])


def fetch_catalog(per_ingredient: int = 5, delay_seconds: float = 0.35) -> dict[str, Any]:
    seen_sdk: set[str] = set()
    seen_slugs: set[str] = set()
    collected: list[dict[str, Any]] = []

    for idx, (keyword, canonical_name, default_rx, dev_price) in enumerate(TARGETS):
        if idx > 0:
            time.sleep(delay_seconds)
        raw_items = query_dav(keyword, max_results=40)
        picked = 0
        for raw in raw_items:
            if picked >= per_ingredient:
                break
            if raw.get("isHetHan") is True or raw.get("isDaRutSoDangKy") is True:
                continue
            sdk = clip(raw.get("soDangKy"), 30)
            ten = clip(raw.get("tenThuoc"), 200)
            co_ban = raw.get("thongTinThuocCoBan") or {}
            dang_ky = raw.get("thongTinDangKyThuoc") or {}
            nsx = raw.get("congTySanXuat") or {}
            hoat_chat_raw = clip(co_ban.get("hoatChatChinh"), 250)
            dosage = clip(co_ban.get("dangBaoChe"), 60)
            strength = clip(co_ban.get("hamLuong"), 40)

            if not sdk or not ten or not hoat_chat_raw:
                continue
            if sdk in seen_sdk:
                continue
            if not is_single_ingredient(hoat_chat_raw, keyword, dosage, strength, ten):
                continue

            base_slug = slugify(f"{ten}-{sdk}")
            slug = base_slug[:220]
            if slug in seen_slugs:
                continue

            seen_sdk.add(sdk)
            seen_slugs.add(slug)

            packaging = clip(co_ban.get("dongGoi"), 100)

            collected.append(
                {
                    "name": ten,
                    "slug": slug,
                    "registrationNumber": sdk,
                    "dosageForm": dosage or None,
                    "packageSize": packaging or None,
                    "prescription": default_rx,
                    "referencePriceVnd": dev_price,
                    "activeIngredient": canonical_name,
                    "rawActiveIngredient": hoat_chat_raw,
                    "strength": strength or None,
                    "decisionNumber": clip(dang_ky.get("soQuyetDinh"), 80) or None,
                    "issuedDate": (dang_ky.get("ngayCapSoDangKy") or "")[:10] or None,
                    "expiryDate": (dang_ky.get("ngayHetHanSoDangKy") or "")[:10] or None,
                    "manufacturer": clip(nsx.get("tenCongTySanXuat"), 200) or None,
                    "country": clip(nsx.get("nuocSanXuat"), 80) or None,
                }
            )
            picked += 1

        print(f"  {keyword:<16} -> lấy {picked} thuốc còn hiệu lực")

    return {
        "source": "Cục Quản lý Dược – Bộ Y tế Việt Nam (DAV)",
        "portalUrl": DAV_PORTAL_URL,
        "apiUrl": DAV_API_URL,
        "fetchedAt": dt.datetime.now(dt.timezone.utc).isoformat(),
        "notes": (
            "Số đăng ký, tên thuốc, hoạt chất, dạng bào chế, quy cách lấy trực tiếp từ cổng công khai DAV. "
            "Giá bán lẻ (`referencePriceVnd`) chỉ dùng làm giá tham chiếu dev/demo khi cột `gia` đang NULL. "
            "Cờ `prescription` phân loại bảo thủ theo hoạt chất đơn chất."
        ),
        "count": len(collected),
        "items": collected,
    }


def generate_sql(catalog: dict[str, Any]) -> str:
    lines: list[str] = [
        "-- Danh mục thuốc cấp phép lưu hành từ Cục Quản lý Dược – Bộ Y tế (DAV)",
        f"-- Nguồn: {catalog.get('portalUrl', DAV_PORTAL_URL)}",
        f"-- Thời điểm lấy: {catalog.get('fetchedAt', '')}",
        f"-- Số lượng mặt hàng: {catalog.get('count', len(catalog.get('items', [])))}",
        "--",
        "-- Script idempotent: chạy lại nhiều lần không tạo bản ghi trùng.",
        "-- Cột `gia` chỉ gán giá tham chiếu dev/demo khi chưa có giá (COALESCE).",
        "",
        "BEGIN;",
        "",
    ]

    ingredients = sorted({item["activeIngredient"] for item in catalog.get("items", []) if item.get("activeIngredient")})
    if ingredients:
        lines.append("-- 1. Hoạt chất")
        for ing in ingredients:
            lines.append(
                f"INSERT INTO hoat_chat (ten) VALUES ({sql_str(clip(ing, 150))}) ON CONFLICT (ten) DO NOTHING;"
            )
        lines.append("")

    lines.append("-- 2. Thuốc và liên kết hoạt chất")
    for item in catalog.get("items", []):
        name = clip(item["name"], 200)
        slug = clip(item["slug"], 220)
        sdk = clip(item.get("registrationNumber"), 30) or None
        dosage = clip(item.get("dosageForm"), 60) or None
        pack = clip(item.get("packageSize"), 100) or None
        rx = "true" if item.get("prescription", True) else "false"
        ref_price = int(item.get("referencePriceVnd") or 0)
        ing = clip(item.get("activeIngredient"), 150)
        strength = clip(item.get("strength"), 40) or None

        lines.append(
            "INSERT INTO thuoc (ten, slug, so_dang_ky, dang_bao_che, quy_cach, ke_don, gia) VALUES ("
            f"{sql_str(name)}, {sql_str(slug)}, {sql_str(sdk)}, {sql_str(dosage)}, {sql_str(pack)}, {rx}, {ref_price}) "
            "ON CONFLICT (slug) DO UPDATE SET "
            "ten = EXCLUDED.ten, "
            "so_dang_ky = EXCLUDED.so_dang_ky, "
            "dang_bao_che = EXCLUDED.dang_bao_che, "
            "quy_cach = EXCLUDED.quy_cach, "
            "ke_don = EXCLUDED.ke_don, "
            "gia = COALESCE(thuoc.gia, EXCLUDED.gia);"
        )
        lines.append(
            "INSERT INTO thuoc_hoat_chat (thuoc_id, hoat_chat_id, ham_luong) "
            f"SELECT t.id, h.id, {sql_str(strength)} "
            f"FROM thuoc t JOIN hoat_chat h ON h.ten = {sql_str(ing)} "
            f"WHERE t.slug = {sql_str(slug)} "
            "ON CONFLICT (thuoc_id, hoat_chat_id) DO UPDATE SET ham_luong = EXCLUDED.ham_luong;"
        )

    lines.extend(["", "COMMIT;", ""])
    return "\n".join(lines)


def main() -> None:
    parser = argparse.ArgumentParser(description="Fetch DAV licensed drug catalog and emit PostgreSQL SQL.")
    parser.add_argument("--per-ingredient", type=int, default=5, help="Số thuốc lấy mỗi hoạt chất (mặc định: 5)")
    parser.add_argument("--from-json", type=pathlib.Path, default=None, help="Sinh lại SQL từ tệp JSON sẵn có")
    parser.add_argument("--out-json", type=pathlib.Path, default=DEFAULT_JSON)
    parser.add_argument("--out-sql", type=pathlib.Path, default=DEFAULT_SQL)
    args = parser.parse_args()

    if args.from_json:
        catalog = json.loads(args.from_json.read_text(encoding="utf-8"))
        print(f"Đọc {len(catalog.get('items', []))} bản ghi từ {args.from_json}")
    else:
        print("Đang lấy dữ liệu công khai từ Cục Quản lý Dược – Bộ Y tế...")
        catalog = fetch_catalog(per_ingredient=args.per_ingredient)
        args.out_json.parent.mkdir(parents=True, exist_ok=True)
        args.out_json.write_text(json.dumps(catalog, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"Đã ghi {catalog['count']} thuốc vào {args.out_json}")

    sql_text = generate_sql(catalog)
    args.out_sql.parent.mkdir(parents=True, exist_ok=True)
    args.out_sql.write_text(sql_text, encoding="utf-8")
    print(f"Đã sinh SQL idempotent tại {args.out_sql}")


if __name__ == "__main__":
    main()
