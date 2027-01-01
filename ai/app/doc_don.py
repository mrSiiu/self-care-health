"""Đọc ảnh đơn thuốc: tìm dòng (RapidOCR), đọc chữ (VietOCR đã fine-tune), ghép thành từng thuốc.

Mô hình nạp một lần ở lần đọc đầu tiên. Ảnh chỉ nằm trong bộ nhớ, không ghi ra đĩa hay nhật ký.
"""

import io
import math
import os
import re
import threading
import unicodedata

import numpy as np

from app.ghep_don import R_DAU, kd, thanh_ket_qua

TEP = os.environ.get("DOC_DON_MODEL", "models/vietocr_don_thuoc_v2.pth")
PHIEN_BAN = "vietocr_don_thuoc_v2+luat2"
HE_SO, CHAN, NGUONG = (1.1727300724193477, .4222836163560162, .14717172649234853), -1.4052785722004193, .98
CNN = dict(ss=[[2, 2], [2, 2], [2, 1], [2, 1], [1, 1]], ks=[[2, 2], [2, 2], [2, 1], [2, 1], [1, 1]], hidden=256)
S2S = dict(encoder_hidden=256, decoder_hidden=256, img_channel=256, decoder_embedded=256, dropout=.1)
BANG_CHU = 'aAàÀảẢãÃáÁạẠăĂằẰẳẲẵẴắẮặẶâÂầẦẩẨẫẪấẤậẬbBcCdDđĐeEèÈẻẺẽẼéÉẹẸêÊềỀểỂễỄếẾệỆfFgGhHiIìÌỉỈĩĨíÍịỊjJkKlLmMnNoOòÒỏỎõÕóÓọỌôÔồỒổỔỗỖốỐộỘơƠờỜởỞỡỠớỚợỢpPqQrRsStTuUùÙủỦũŨúÚụỤưƯừỪửỬữỮứỨựỰvVwWxXyYỳỲỷỶỹỸýÝỵỴzZ0123456789!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~ '
_khoa, _m = threading.Lock(), {}


class ChuaSanSang(RuntimeError):
    """Thiếu tệp mô hình hoặc thư viện."""


class AnhHong(ValueError):
    """Tệp gửi lên không phải ảnh đọc được."""


def _nap():
    if _m: return
    if not os.path.exists(TEP): raise ChuaSanSang(f"Không thấy tệp mô hình {TEP}")
    try:
        import torch
        from rapidocr import RapidOCR
        from vietocr.model.transformerocr import VietOCR
        from vietocr.model.vocab import Vocab
    except ImportError as e: raise ChuaSanSang(f"Thiếu thư viện: {e.name}") from e
    tv = Vocab(BANG_CHU); m = VietOCR(len(tv), "vgg19_bn", {**CNN, "pretrained": False}, S2S, "seq2seq")
    m.load_state_dict(torch.load(TEP, map_location="cpu", weights_only=True)); m.eval()
    nhom = {}; cung = torch.empty(len(tv), dtype=torch.long)      # chữ hoa và chữ thường của cùng một chữ vào một nhóm
    for i in range(len(tv)): cung[i] = nhom.setdefault(tv.i2c[i].lower() if i > 3 else ("đặc biệt", i), len(nhom))
    _m.update(torch=torch, tv=tv, m=m, cung=cung, n=len(nhom), tim=RapidOCR(params={"Det.box_thresh": .3}))


def _doc_dong(a):
    torch, tv, m = _m["torch"], _m["tv"], _m["m"]; import cv2
    h, w = a.shape; r = min(max(math.ceil(32 * w / h / 10) * 10, 32), 768); a = cv2.resize(a, (r, 32), interpolation=cv2.INTER_AREA if h > 32 else cv2.INTER_CUBIC)
    with torch.no_grad():
        x = torch.from_numpy(a).float().div(255)[None, None].expand(-1, 3, -1, -1)
        nho = m.transformer.forward_encoder(m.cnn(x)); t = torch.full((1, 1), tv.go); thap, tong, ra = 1., 0., []
        for _ in range(130):
            o, nho = m.transformer.forward_decoder(t, nho); xs = o[0, -1].softmax(-1); c = int(xs.argmax())
            # Độ chắc cộng cả bản hoa và bản thường: nhãn huấn luyện ghi lẫn CHIều/Chiều nên khác hoa thường không phải là đọc sai
            p = min(1., float(xs[_m["cung"] == _m["cung"][c]].sum())); thap = min(thap, p); tong += math.log(max(p, 1e-6))
            if c == tv.eos: break
            ra.append(c); t = torch.tensor([[c]])
    s = re.sub(r"\s+", " ", unicodedata.normalize("NFC", "".join(tv.i2c[j] for j in ra if j > 3))).strip()
    q = min(max(thap, 1e-6), 1 - 1e-6); z = HE_SO[0] * math.log(q / (1 - q)) + HE_SO[1] * tong / (len(s) + 1) * 10 + HE_SO[2] * math.log1p(len(s)) + CHAN
    return s, 1 / (1 + math.exp(-z))


def _cat(xam, q):
    import cv2
    q = q.astype(np.float32); w = int(max(np.linalg.norm(q[1] - q[0]), np.linalg.norm(q[2] - q[3]))); h = int(max(np.linalg.norm(q[3] - q[0]), np.linalg.norm(q[2] - q[1])))
    e = max(2, int(.08 * h)); T = cv2.getPerspectiveTransform(q, np.float32([[e, e], [w + e, e], [w + e, h + e], [e, h + e]]))
    return cv2.warpPerspective(xam, T, (w + 2 * e, h + 2 * e), borderMode=cv2.BORDER_REPLICATE)


def _cac_dong(anh):
    import cv2
    from PIL import Image
    if max(anh.size) > 2600: anh.thumbnail((2600, 2600))
    if max(anh.size) < 1600: f = min(3, 1600 / max(anh.size)); anh = anh.resize((round(anh.width * f), round(anh.height * f)), Image.LANCZOS)
    a = np.asarray(anh); xam = cv2.cvtColor(a, cv2.COLOR_RGB2GRAY); kq = _m["tim"](a[:, :, ::-1], use_det=True, use_cls=False, use_rec=False)
    if kq.boxes is None or not len(kq.boxes): return [], anh.size
    B = np.array(kq.boxes, np.float32); rong = np.linalg.norm(B[:, 1] - B[:, 0], axis=1)
    nghieng = np.median(((B[:, 1, 1] - B[:, 0, 1]) / np.maximum(B[:, 1, 0] - B[:, 0, 0], 1))[rong >= np.median(rong)])
    d, ds, H = [], [_doc_dong(_cat(xam, q)) for q in B], float(np.median(np.linalg.norm(B[:, 3] - B[:, 0], axis=1)))
    mep = [B[i, 0, 0] for i, (s, p) in enumerate(ds) if R_DAU.match(kd(s)) and p > .3]
    if mep:                                              # khung dính nét viết tay bên lề: cắt bỏ phần lề rồi đọc lại
        L = float(np.median(mep)) - .3 * H
        for i, q in enumerate(B):
            if q[0, 0] < L - .8 * H and q[1, 0] > L + 5 * H:
                x2 = q[1, 0]; t = None
                for lech in (-.2, 0, .2):                # tâm dòng lấy theo mép phải, thử vài độ lệch rồi giữ bản chắc nhất
                    yp = (q[1, 1] + q[2, 1]) / 2 + lech * H; yt = yp - nghieng * (x2 - L); m = np.float32([[L, yt - H / 2], [x2, yp - H / 2], [x2, yp + H / 2], [L, yt + H / 2]]); z = _doc_dong(_cat(xam, m))
                    if t is None or z[1] > t[1][1]: t = (m, z)
                if t[1][1] > ds[i][1] or R_DAU.match(kd(t[1][0])): B[i], ds[i] = t
    for q, (s, p) in zip(B, ds):
        s = re.sub(r"^[^\w]{1,2}\s*(?=\d{1,2}\s*[.)]\s*\w)", "", s)      # nét bút dính trước số thứ tự
        if s: d.append(dict(chu=s, tin=p, x=float(q[:, 0].min()), phai=float(q[:, 0].max()), y=float(q[[0, 3], 1].mean() - nghieng * q[[0, 3], 0].mean()), h=float(np.linalg.norm(q[3] - q[0])), vung=[round(float(v)) for v in (q[:, 0].min(), q[:, 1].min(), q[:, 0].max(), q[:, 1].max())]))
    return d, anh.size


def doc(noi_dung: bytes) -> dict:
    from PIL import Image, ImageOps, UnidentifiedImageError
    try: anh = ImageOps.exif_transpose(Image.open(io.BytesIO(noi_dung), formats=("JPEG", "PNG"))).convert("RGB")
    except (UnidentifiedImageError, OSError, ValueError, SyntaxError, Image.DecompressionBombError) as e: raise AnhHong("Không mở được ảnh JPG hoặc PNG") from e
    with _khoa: _nap(); d, (rong, cao) = _cac_dong(anh)
    thuoc, canh_bao, khac = thanh_ket_qua(d, NGUONG)
    if not d: canh_bao = ["Không tìm thấy dòng chữ nào. Hãy chụp gần hơn, đủ sáng, để đơn thẳng đứng."]
    return dict(phien_ban_mo_hinh=PHIEN_BAN, rong=rong, cao=cao, thuoc=thuoc, canh_bao=canh_bao, dong_khac=khac)
