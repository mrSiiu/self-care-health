# Dịch vụ AI

FastAPI phục vụ `GET /health`, hỏi đáp theo kịch bản và đọc ảnh đơn thuốc. Luồng trợ lý và hợp đồng dự kiến nằm trong [kiến trúc](../docs/architecture.md). Compose chỉ dựng thư mục này.

```sh
python -m pip install -r requirements-dev.txt
python -m pytest -q
python -m uvicorn app.nha_thuoc:app --port 8000
```

Test dùng mô hình giả nên không cần tệp mô hình và thư viện nặng.

## Đọc đơn thuốc

`POST /internal/v1/prescriptions/read` nhận multipart, trường `file` là ảnh JPEG hoặc PNG tối đa 5 MB. Kết quả là bản nháp để khách và dược sĩ kiểm tra.

| Tệp | Việc |
| --- | --- |
| `app/doc_don.py` | Tìm dòng bằng RapidOCR, đọc chữ bằng VietOCR, tính độ tin cậy |
| `app/ghep_don.py` | Ghép các mẩu chữ thành từng thuốc |
| `app/don_thuoc/` | Nhận ảnh, đổi kết quả sang hợp đồng backend, mã lỗi |

Ngưỡng 0,98 chỉ đúng với cách tính độ tin cậy trong `doc_don.py`. Không thay riêng một trong hai.

### Đặt mô hình

Chép `vietocr_don_thuoc_v2.pth` vào `ai/models/`. Thư mục này bị Git và Docker build bỏ qua, compose gắn vào container ở chế độ chỉ đọc. Kiểm tra SHA-256 trước khi chạy:

```text
b41a74d18ce209943e8af7521edc5d66b0699204b114c8855c37636ca02ae333
```

Chạy mô hình thật ngoài Docker:

```sh
python -m pip install -r requirements.txt -r requirements-doc-don.txt
python -m pip install --no-deps -r requirements-vietocr.txt
python -m uvicorn app.nha_thuoc:app --port 8000
```

Mô hình nạp ngầm khi khởi động, không tải gì từ Internet. Ảnh được xử lý lần lượt.

### Quy ước kết quả

- Không đọc được thì trả `null`. `so_ngay` chỉ có khi đơn ghi rõ, không tính từ số lượng.
- `lieu_moi_lan` và `so_lan_ngay` chỉ điền khi mọi buổi có uống cùng một liều. Trường hợp khác để `null`, nguyên văn nằm trong `cach_dung_goc`.
- Backend tô vàng khi `tin_cay` < 0,98. Dòng cần xem lại vì lý do khác, như thiếu số lượng, được gửi `tin_cay` tối đa 0,979.
- Đơn có cảnh báo sót thuốc (thiếu số thứ tự, lệch với "Cộng khoản") thì mọi dòng đều bị hạ xuống 0,979 để tô vàng.
- `khung_chu` là `[trái, trên, phải, dưới]` trên ảnh gốc đã xoay theo EXIF.
- `items` rỗng: không thấy thuốc, hoặc ảnh ngang, ngược, mờ đến mức quá nửa số mẩu chữ không đọc được. 422: ảnh hỏng. 503: thiếu mô hình hoặc đang bận.

### Giới hạn

- Mô hình học từ bộ VAIPE-P (toa in từ máy tính) và chữ tự sinh. Đơn viết tay và mẫu đơn ngoài bộ này chưa được đánh giá.
- Ảnh phải thẳng đứng. Chỉ tự xoay theo EXIF và bù độ nghiêng nhỏ.
- Sót thuốc cuối danh sách chỉ được phát hiện khi đơn có dòng "Cộng khoản". Khách vẫn cần đếm lại số thuốc.
