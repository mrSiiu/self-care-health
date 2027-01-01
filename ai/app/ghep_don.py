"""Ghép các dòng chữ đọc được trên đơn thành từng thuốc, bằng luật. Không cần mô hình nên kiểm thử được riêng.

Chỉ chép lại những gì in trên đơn. Không suy ra liều, không gợi ý thuốc (luật L3).
"""

import re
import unicodedata

import numpy as np

def kd(s): return "".join(c for c in unicodedata.normalize("NFD", s.lower().replace("đ", "d")) if unicodedata.category(c) != "Mn")
DON_VI = r"(vien|goi|ong|lo|tuyp|chai|hop|vi|mieng|muong|giot|cai|but)"
R_DAU = re.compile(r"^(\d{1,2})\s*[.,):/-]\s*(?=[a-z(])")
R_DUNG = re.compile(r"\b(uong|boi|thoa|nho|xit|ngam|tiem|dat|suc mieng|sang|trua|chieu|toi|truoc an|sau an|moi lan|lan/ngay|khi dau|khi sot|khi can)\b")
R_SL = re.compile(r"^(sl|so luong|x)\s*[:.;-]?\s*(\d+)\b|^(\d+)\s*" + DON_VI + r"$"); R_DV = re.compile("^" + DON_VI + "$")
R_HL = re.compile(r"\d\s*(mg|mcg|ml|g|ui|iu|%)\b")
R_HET = re.compile(r"\b(loi dan|bac si|tai kham|kham lai|cong khoan|nguoi (benh|nhan)|ngay\s*\d{1,2}\s*thang)\b")
R_GHI = re.compile(r"^ghi chu\b"); R_NHAN = re.compile(r"^(ghi chu)?\s*:?\s*(uong)?\s*:?\s*$")
BUOI = {"sang": "Sáng", "trua": "Trưa", "chieu": "Chiều", "toi": "Tối"}
def so(t): return eval_ps(t) if "/" in t else float(t.replace(",", "."))
def eval_ps(t): a, b = t.split("/"); return float(a) / float(b) if float(b) else 0.
SO = r"(\d+/\d+|\d+(?:[.,]\d+)?)"

def tach_lich(dung):
    s = kd(dung); lich, ghi = {}, []
    chung = re.search(r"moi lan\s*" + SO, s) or re.search(SO + r"\s*" + DON_VI, s)
    for b in BUOI:
        m = re.search(rf"\b{b}\b(?!\s*(?:sang|trua|chieu|toi)\b)\s*:?\s*(?:uong\s*)?{SO}\s*{DON_VI}", s)
        if m: lich[b] = so(m.group(1))
        elif re.search(rf"\b{b}\b", s): lich[b] = so(chung.group(1)) if chung else None
    if re.search(r"\bkhi (dau|sot|can|ngua|ho)\b", s): ghi.append("Dùng khi cần: không đặt giờ cố định")
    elif not lich:
        n = re.search(r"(\d+)\s*lan", s); ghi.append((f"{n.group(1)} lần/ngày, mỗi lần {chung.group(1)}. " if n and chung else "") + "Đơn không ghi rõ buổi: cần chọn tay")
    elif None in lich.values(): ghi.append("Không rõ lượng mỗi lần")
    return lich, ghi

def ghep(d):
    """d: danh sách dict(chu, tin, x, y, h) với y đã bù độ nghiêng."""
    dau = [r for r in d if R_DAU.match(kd(r["chu"])) and not re.match(r"^\d{1,2}/\d", r["chu"])]
    if not dau: dau = [r for r in d if R_HL.search(kd(r["chu"])) and not R_DUNG.search(kd(r["chu"]))]
    if not dau: return [], d
    trai = np.median([r["x"] for r in dau]); dau = sorted([r for r in dau if abs(r["x"] - trai) < 6 * r["h"]], key=lambda r: r["y"])
    # "Ghi chú  Uống:" in dưới từng thuốc là nhãn cách dùng; chỉ "Ghi chú" đứng riêng cuối đơn mới là hết danh sách
    cuoi, g = dau[-1], [r for r in d if R_GHI.search(kd(r["chu"]))]; rieng = any(dau[0]["y"] < r["y"] < cuoi["y"] for r in g)
    ngoai = [r for r in g if not rieng and "uong" not in kd(r["chu"]) and r["y"] > cuoi["y"] + 3 * cuoi["h"]]
    het = min([r["y"] for r in d if (R_HET.search(kd(r["chu"])) or any(r is z for z in ngoai)) and r["y"] > dau[-1]["y"] + .5 * r["h"]] or [1e9])
    cot = max((r["x"] for r in dau)) + .4 * max(1, max(r["x"] for r in d) - trai)                       # bắt đầu vùng cột số lượng
    le = [r for r in d if r["phai"] < trai + .5 * r["h"] or (r["x"] < trai - 1.2 * r["h"] and r["tin"] < .5)]; d = [r for r in d if not any(r is z for z in le)]
    for r in le: r["le"] = dau[0]["y"] - 2 * r["h"] < r["y"] < het and r["tin"] < .5
    moc = [r["y"] - .6 * r["h"] for r in dau] + [het - .3 * dau[-1]["h"]]; thuoc = [dict(ten=[], dung=[], sl=[], dv=[], dong=[], so=int(m.group(1)) if (m := R_DAU.match(kd(r["chu"]))) else None) for r in dau]; thua = le
    hang_y, y0 = {}, None                            # các mẩu cùng một hàng: đọc từ trái sang phải
    for r in sorted(d, key=lambda r: r["y"]):
        if y0 is None or r["y"] - y0 > .6 * r["h"]: y0 = r["y"]
        hang_y[id(r)] = y0
    for r in sorted(d, key=lambda r: (hang_y[id(r)], r["x"])):
        k = next((i for i in range(len(dau)) if moc[i] <= r["y"] < moc[i + 1]), None)
        if k is None: thua.append(r); continue
        if R_NHAN.match(kd(r["chu"])): continue
        t, s = thuoc[k], kd(r["chu"]); t["dong"].append(r); m = R_SL.match(s)
        if r is dau[k]: t["ten"].insert(0, r["chu"])
        elif m: t["sl"].append(m.group(2) or m.group(3)); u = re.search(DON_VI, s); t["dv"] += [r["chu"].split()[-1]] if u else []
        elif re.match(r"^\d{1,4}$", s) and r["x"] > cot: t["sl"].append(s)
        elif R_DV.match(s): t["dv"].append(r["chu"])
        elif R_DUNG.search(s) or t["dung"]: t["dung"].append(r["chu"])
        else: t["ten"].append(r["chu"])
    return thuoc, thua


NGOAI = re.compile(r"\b(boi|thoa|nho|xit|suc mieng)\b")
COT = {"sang": "lieu_sang", "trua": "lieu_trua", "chieu": "lieu_chieu", "toi": "lieu_toi"}


def gon(s):
    """CHIều, TốI, SÁNG viết về một kiểu để dược sĩ dễ đọc. Con số giữ nguyên."""
    return re.sub(r"(?i)\b(sáng|trưa|chiều|tối)\b", lambda m: m[0].lower(), re.sub(r"\s+", " ", s)).strip()


def thanh_ket_qua(d, nguong):
    """d: danh sách dict(chu, tin, x, phai, y, h, vung). Trả về (thuoc, canh_bao, dong_khac)."""
    thuoc, thua = ghep(d) if d else ([], [])
    ra = []
    for i, t in enumerate(thuoc, 1):
        dung = " ".join(t["dung"]); lich, ly_do = tach_lich(dung) if dung else ({}, ["Không thấy cách dùng"])
        s = kd(dung); ngoai = bool(NGOAI.search(s)); khi_can = any("khi cần" in x for x in ly_do)
        sl = int(t["sl"][0]) if t["sl"] else None
        if not sl: sl = None; ly_do.append("Không thấy số lượng")
        elif len(set(t["sl"])) > 1: ly_do.append("Nhiều số lượng: " + ", ".join(t["sl"]) + ". Có thể lẫn với thuốc bị sót tên")
        if ngoai: ly_do = [x for x in ly_do if "lượng mỗi lần" not in x]; ly_do.append("Thuốc dùng ngoài: chọn giờ bằng tay")
        # Đọc rõ mọi buổi được ghi thì buổi không ghi là 0; chưa chắc thì để None, không được hiểu là 0
        du = bool(lich) and None not in lich.values() and not ngoai and not khi_can
        lieu = {c: (float(lich.get(b, 0)) if du else None if ngoai or khi_can else lich.get(b)) for b, c in COT.items()}
        so_ngay = None
        if du and sl and sum(lieu.values()):
            n = sl / sum(lieu.values())
            if abs(n - round(n)) < .01: so_ngay = round(n)
            else: ly_do.append(f"Số lượng không chia hết cho số viên mỗi ngày ({n:.1f} ngày)")
        kem = [r["chu"] for r in t["dong"] if r["tin"] < nguong]
        if kem: ly_do.append("AI không chắc ở: " + " | ".join(kem))
        ra.append(dict(thu_tu=i, ten_ai_doc=" ".join(t["ten"])[:255], tin_cay=round(min(r["tin"] for r in t["dong"]), 3), so_luong_ke=sl, don_vi=(t["dv"][0].lower()[:20] if t["dv"] else None),
                       cach_dung=gon(dung), **lieu, khi_can=khi_can, duong_dung="NHO" if re.search(r"\bnho\b", s) else "BOI" if re.search(r"\b(boi|thoa)\b", s) else "KHAC" if ngoai or re.search(r"\b(ngam|tiem|dat)\b", s) else "UONG" if re.search(r"\buong\b", s) or lich else None,
                       so_ngay=so_ngay, can_xem_lai=bool(ly_do), ly_do=ly_do, vung=[r["vung"] for r in t["dong"]]))
    cb = []
    if not thuoc: cb.append("Chưa tách được danh sách thuốc. Hãy nhập tay hoặc chụp lại.")
    co = {t["so"] for t in thuoc if t["so"]}; thieu = sorted(set(range(1, max(co, default=0) + 1)) - co)
    if thieu: cb.append("Có thể sót thuốc số " + ", ".join(map(str, thieu)))
    ck = next((int(m[1]) for r in d if (m := re.search(r"cong khoan\s*:?\s*(\d{1,2})\b", kd(r["chu"])))), None)
    if ck and thuoc and ck != len(thuoc): cb.append(f"Đơn ghi cộng khoản {ck} nhưng chỉ tìm thấy {len(thuoc)} thuốc")
    if any(r.get("le") for r in thua): cb.append("Có chữ viết tay cạnh danh sách thuốc, AI không đọc được")
    return ra, cb, [r["chu"] for r in thua]
