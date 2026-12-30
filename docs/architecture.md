# Kiến trúc nhà thuốc và trợ lý sức khỏe

Monorepo giữ Next.js, Spring Boot, FastAPI và Docker Compose. Luồng mua hàng tham khảo các nhà thuốc trực tuyến. Luồng hỏi đáp tham khảo cách Ada đặt câu hỏi tiếp theo theo thông tin đã thu thập. Giao diện và nội dung dùng nhận diện riêng.

```mermaid
flowchart LR
    U[Khách hàng] --> Web[Next.js]
    P[Dược sĩ] --> Web
    Web -->|/api/v1| API[Spring Boot]
    API --> DB[(PostgreSQL)]
    API --> Media[(MinIO riêng tư)]
    API -->|Dữ kiện tối thiểu| AI[FastAPI nội bộ]
    API -.-> Mail[Mailpit trong môi trường thử]
```

| Phần | Trách nhiệm | Hiện trạng |
| --- | --- | --- |
| Frontend | Danh mục, chi tiết, giỏ, gửi đơn thuốc, theo dõi đơn, hộp thoại hỏi đáp | Chế độ API cho luồng nhà thuốc cốt lõi và chế độ demo cho dữ liệu minh họa |
| Backend | Xác thực, phân quyền, danh mục, tồn kho, đơn thuốc, checkout, phiên chat, chuyển dược sĩ | [API backend](backend-api.md) triển khai các luồng cốt lõi, API chăm sóc và quản trị |
| AI | Xử lý đầu vào giới hạn, hỏi theo kịch bản, tóm tắt | FastAPI hỏi đáp theo kịch bản, không gọi LLM bên ngoài |
| Infra | Mạng, cấu hình môi trường, volume, CI | Compose cho phát triển và demo |

## Modular monolith ở backend

`backend/` đóng gói thành một ứng dụng Spring Boot. Mỗi module tách ca sử dụng, luật nghiệp vụ, cổng và adapter. Module giao tiếp qua ca sử dụng công khai. PostgreSQL giữ các bất biến liên quan đến đơn thuốc, đặt thuốc và lịch uống. Các adapter đọc tổng hợp dữ liệu khi cần, trong phạm vi quyền hiện tại. Xem [cấu trúc backend](../backend/README.md) để biết module và cách chạy kiểm thử.

## Mua hàng

1. Khách tìm sản phẩm, chọn điểm bán và mở giỏ. Backend trả thông tin giá, tồn và yêu cầu đơn thuốc.
2. Với mặt hàng cần đơn, khách tải ảnh riêng tư. Nếu có OCR, khách xác nhận bản nháp và dược sĩ xét duyệt. Quyết định duyệt gắn với phiên bản đơn, khách hàng và mặt hàng được duyệt.
3. Backend kiểm tra lại giỏ ngay khi xác nhận checkout. Trong giao dịch, kiểm tra tồn, tính tiền từ bảng giá, giữ tồn và tạo đơn. Khóa idempotency theo người dùng giúp tránh tạo đơn trùng do gửi lại. Mỗi lần thay đổi giỏ hoặc đơn thuốc cần kiểm tra lại các điều kiện liên quan.
4. Khách nhận mã đơn và xem trạng thái. Dược sĩ xem hàng đợi duyệt theo quyền được cấp.

## Hỏi đáp và chuyển tiếp

```mermaid
flowchart TD
    A[Khách mở phiên và nhập câu hỏi] --> B[Backend kiểm tra quyền và lưu lượt]
    B --> C[AI nhận ngữ cảnh tối thiểu]
    C --> D{Kết quả có cấu trúc}
    D -->|Cần thêm dữ kiện| E[Hiện câu hỏi đã duyệt]
    E --> B
    D -->|Có nội dung phù hợp| F[Hiện tài liệu đã duyệt hoặc tóm tắt]
    D -->|Ngoài phạm vi hoặc dịch vụ lỗi| G[Hiện lối chuyển nhân viên]
    D -->|Quy tắc an toàn đã duyệt khớp| H[Hiện hướng dẫn trợ giúp ưu tiên]
    F --> G
    G --> I[Khách chọn cho chia sẻ tóm tắt]
    I --> J[Backend tạo yêu cầu trong hàng đợi]
```

Phiên ghi trạng thái `OPEN`, `HANDOFF_REQUESTED` hoặc `CLOSED`. Kết quả của một lượt hỏi là `ASK`, `INFO`, `HANDOFF` hoặc `URGENT_GUIDANCE`. Backend kiểm tra kết quả trước khi hiển thị. AI không gọi checkout, tra đơn theo định danh hoặc thay đổi hồ sơ. Khách chỉ chuyển phần tóm tắt cho dược sĩ sau khi xem nội dung và chọn chia sẻ.

## Hợp đồng API ở bước thiết kế

Đường dẫn để tích hợp hiện tại nằm trong [API backend đang có](backend-api.md). Bảng dưới giữ cách phân chia trách nhiệm ở bước thiết kế.

| Phương thức | Đường dẫn | Trách nhiệm chính |
| --- | --- | --- |
| GET | /api/v1/products | Lọc, phân trang danh mục |
| POST | /api/v1/prescriptions | Khởi tạo hồ sơ đơn thuốc của khách |
| POST | /api/v1/pharmacist/prescriptions/{id}/reviews | Duyệt hoặc yêu cầu bổ sung |
| POST | /api/v1/orders | Xác nhận giỏ và tạo đơn |
| POST | /api/v1/chat/sessions | Tạo phiên chat |
| POST | /api/v1/chat/sessions/{id}/messages | Nhận lượt hỏi và trả phản hồi đã kiểm tra |
| POST | /api/v1/chat/sessions/{id}/handoff | Chuyển tóm tắt có đồng ý |
| POST | /internal/v1/intake/turn | Backend gửi dữ kiện đã lọc sang AI |
| POST | /internal/v1/prescriptions/read | Backend gửi ảnh đơn (multipart, trường `file`), AI chép lại các dòng thuốc. 422 khi ảnh hỏng, 503 khi thiếu mô hình. Chưa triển khai ở `ai/` |

Chốt schema OpenAPI cùng tính năng đầu tiên sử dụng từng API. Hợp đồng AI nên dùng lựa chọn có kiểu rõ ràng như mã câu hỏi và mã hướng dẫn. Không nhận quyết định bán thuốc từ mô hình.

## Thứ tự triển khai

1. Nối một luồng từ danh mục thật tới giỏ và checkout dùng fixture. Kiểm tra giá sửa từ client, hết tồn và gửi lại yêu cầu.
2. Nối ảnh đơn, xác nhận, hàng đợi dược sĩ và chặn checkout nếu chưa duyệt. Kiểm tra truy cập chéo tài khoản và thay đổi phiên bản hồ sơ.
3. Thêm chat theo kịch bản, lưu phiên và chuyển hàng đợi nhân viên. Kiểm tra từ chối chia sẻ, timeout AI, phiên thuộc người khác và câu hỏi ngoài phạm vi.
4. Sau khi có nội dung được duyệt, thêm tóm tắt bằng AI và đánh giá trên bộ tình huống giả lập. Trước khi dùng dữ liệu thật, chốt quyền truy cập, thời hạn lưu và quy trình xóa dữ liệu.
