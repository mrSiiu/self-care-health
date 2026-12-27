# API backend đang có

Tiền tố các đường dẫn là `/api/v1`. API riêng nhận `Authorization: Bearer <token>` từ đăng nhập. Token hết hạn sau một giờ và có thể thu hồi bằng đăng xuất. Người đăng ký chỉ nhận vai trò khách hàng. Tài khoản dược sĩ phải được cấp vai trò và xác minh trong dữ liệu quản trị trước khi sử dụng.

| Hành động | Đường dẫn |
| --- | --- |
| Đăng ký, đăng nhập, đăng xuất | POST /auth/register, /auth/login, /auth/logout |
| Tìm thuốc, chi tiết, điểm bán | GET /medicines?q=&prescription=&page=, /medicines/{slug}, /branches |
| Tải ảnh, xem và liệt kê đơn của mình | POST /me/prescriptions, GET /me/prescriptions, GET /me/prescriptions/{id} |
| Sửa dòng và xác nhận đơn | PUT /me/prescriptions/{id}/items, POST /me/prescriptions/{id}/confirm |
| Xem ảnh đơn | GET /me/prescriptions/{id}/image hoặc GET /pharmacist/prescriptions/{id}/image sau khi nhận đơn |
| Hàng chờ, nhận đơn và quyết định | GET /pharmacist/prescriptions, POST /pharmacist/prescriptions/{id}/claim và /decision |
| Lập phiên, xem và hỏi tiếp | POST /chat/sessions, GET /chat/sessions/{id}, POST /chat/sessions/{id}/messages |
| Đồng ý chuyển tóm tắt | POST /chat/sessions/{id}/handoff |
| Hàng chờ tư vấn, nhận phiên, lập phiếu OTC | GET /pharmacist/consultations, POST /pharmacist/consultations/{id}/claim và /prescription |
| Đặt, xem, hủy đơn | POST /me/orders, GET /me/orders, GET /me/orders/{id}, POST /me/orders/{id}/cancel |

## Luồng đơn thuốc

1. Tải lên dưới dạng multipart, trường `file`. Nhận JPEG hoặc PNG tối đa 5 MB. Ảnh lưu MinIO riêng tư. Hiện trả 202 với `status: CHO_XAC_NHAN` để người dùng nhập tay.
2. Đọc phiên bản và gửi `{ "version": 0, "prescribedDate": "YYYY-MM-DD", "items": [{ "name": "...", "quantity": 1, "usage": "..." }] }` vào API sửa dòng.
3. Xác nhận bằng `{ "version": <phiên bản hiện tại> }`. Dược sĩ nhận đơn trong tối đa 15 phút và đọc ảnh qua API đã xác thực. Lượt xem của dược sĩ được ghi nhật ký.
4. Dược sĩ gửi `{ "version": <phiên bản hiện tại>, "status": "DA_DUYET", "items": [{ "lineId": "<uuid>", "medicineId": "<uuid>", "quantity": 1 }] }`. `TU_CHOI` và `KHUYEN_DI_KHAM` yêu cầu `reason`.

## Đặt thuốc

Gửi `Idempotency-Key: <uuid>` và JSON:

```json
{
  "prescriptionId": "<uuid>",
  "branchId": "<uuid>",
  "receipt": "TAI_QUAY",
  "payment": "TAI_QUAY",
  "items": [{"lineId": "<uuid>", "quantity": 1}]
}
```

Sử dụng khóa cũ để gửi lại cùng nội dung. Đổi nội dung với khóa cũ trả 409. Backend kiểm tra L1 và L2, tự đọc giá và giữ tồn từ lô còn hạn theo thứ tự hạn dùng. Hủy đơn hợp lệ hoàn đúng lô một lần. `ONLINE` là phương thức yêu cầu của schema hiện có. Chưa có cổng thu tiền hoặc xác nhận đã thanh toán.

## Hỏi đáp và chuyển tiếp

Tạo phiên và POST `{ "version": 0, "message": "..." }` vào `/messages`. Có thể gửi lượt đầu với thông điệp trống để nhận câu hỏi mở đầu. Lượt dùng nút lựa chọn gửi `choiceId` theo phản hồi trước. Backend lưu phiên bản và trạng thái từ FastAPI nội bộ, không gửi dữ liệu tới Gemini. Khi FastAPI lỗi, API trả trạng thái chuyển tiếp.

Gọi `/handoff` với `{ "version": <phiên bản hiện tại>, "consent": true }` sau khi khách xem trước tóm tắt. Backend ghi một yêu cầu vào hàng đợi tư vấn. Dược sĩ đã xác minh có thể nhận phiên và lập phiếu chứa thuốc không kê đơn. Khách vẫn phải xác nhận phiếu và phiếu đi qua hàng chờ duyệt trước khi dùng để đặt thuốc.

## Phạm vi

CSDL dùng migration V1–V6. Dữ liệu danh mục, tồn kho, điểm bán và tài khoản dược sĩ cần được nạp bằng quy trình dữ liệu riêng. Frontend hiện dùng dữ liệu demo và chưa chuyển sang các API trên. Chưa có OCR thật, Gemini, thanh toán, tác vụ giao hàng, email, lịch nhắc, xét nghiệm hoặc đặt khám trong phần backend này.
