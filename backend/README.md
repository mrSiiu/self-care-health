# Backend Trạm Thuốc Xa Nhà

Ứng dụng Spring Boot 3 và Java 21 chạy dưới dạng một modular monolith. PostgreSQL, MinIO và FastAPI nội bộ kết nối qua các adapter. Danh sách endpoint, vai trò và ví dụ nằm trong [tài liệu API](../docs/backend-api.md).

Xem [Dual-Track Conversion Pattern cho backend](dual-track-conversion-pattern.md) để triển khai hai nhánh OTC và ETC, giỏ tách lượt đặt và kho theo lô.

## Cấu trúc module

| Module | Trách nhiệm |
| --- | --- |
| identity | Tài khoản, xác thực Bearer, phân quyền, khóa tài khoản và thu hồi phiên |
| catalog | Danh mục, tra cứu, điểm bán, cập nhật catalog và tồn theo lô |
| prescription | Ảnh riêng tư, xác nhận, hàng chờ, duyệt theo phiên bản và đối chiếu hoạt chất |
| order | Giỏ OTC, đề xuất giữ thuốc ETC, đặt và tính tiền, cập nhật tiến độ |
| inventory | Tồn theo lô, FEFO, hoàn tồn và chuyển lô giữa chi nhánh |
| staff | Tra khách theo đồng ý, phiếu thu, tổng kết ca, đề xuất đặt hộ và gateway hóa đơn |
| chat, consultation | Hỏi đáp qua FastAPI, chuyển tóm tắt có đồng ý, nhắn tin với dược sĩ và lập phiếu OTC |
| profile, cabinet | Hồ sơ, múi giờ, dị ứng và tủ thuốc |
| reminder, sharing, dashboard | Lịch uống, ghi nhận liều, chia sẻ có đồng ý và tổng quan cá nhân |

Mỗi module có lớp `application` chứa ca sử dụng, cổng và biên giao dịch. `domain` chứa các luật thuần Java khi module có luật cần tách riêng. `adapter.web` xác thực, phân vai và xử lý HTTP. `adapter.persistence` và `adapter.integration` triển khai các cổng PostgreSQL, MinIO và FastAPI.

Chat gọi ca sử dụng tư vấn để tạo yêu cầu. Tư vấn gọi ca sử dụng đơn thuốc để lập phiếu. Các truy vấn tổng hợp như dashboard nằm trong adapter đọc. Checkout đọc và khóa đơn, giá và tồn trong cùng giao dịch PostgreSQL. Giữ các ràng buộc và trigger tồn tại trong CSDL. Migration V7 bổ sung chỉ mục cho truy vấn đọc và thu hồi phiên. V8–V9 bổ sung đơn vị bán, giỏ, outbox, đề xuất giữ thuốc và đối chiếu báo giá checkout. V10 bổ sung dữ liệu vận hành theo chi nhánh. V11 chỉ cho tạo lịch uống từ dòng đã duyệt và thêm cột lưu kết quả đọc đơn. `ModuleBoundariesTest` kiểm tra hướng phụ thuộc và chu trình giữa các module.

## Chạy và kiểm tra

```bash
./mvnw clean verify  # Windows: .\mvnw.cmd clean verify
```

Kiểm thử tích hợp mặc định dùng PostgreSQL 16 qua Testcontainers. Khi chạy PostgreSQL cục bộ, đặt `TEST_POSTGRES_URL`, `TEST_POSTGRES_USER` và `TEST_POSTGRES_PASSWORD` trỏ tới cơ sở dữ liệu dành riêng cho kiểm thử. Kiểm thử tạo dữ liệu giả và chạy migration trên CSDL đó.

Chạy Spring Boot ngoài Docker bằng `./mvnw spring-boot:run`. Xem [hướng dẫn infra](../infra/README.md) để cấu hình PostgreSQL, MinIO và FastAPI. Ảnh đơn dùng `PRESCRIPTION_STORAGE_URL`, `PRESCRIPTION_STORAGE_USER`, `PRESCRIPTION_STORAGE_PASSWORD` và `PRESCRIPTION_STORAGE_BUCKET`. Trợ lý và phần đọc ảnh đơn dùng `INTAKE_URL`. Thời gian chờ đọc ảnh mặc định 30 giây, đổi bằng `PRESCRIPTION_READER_TIMEOUT` (ví dụ `45s`).

## Quan sát backend

- Phản hồi API có `X-Request-Id` do server tạo để đối chiếu với ngữ cảnh log của request. Phản hồi riêng tư có `Cache-Control: no-store`.
- Các endpoint quản trị qua HTTP chỉ công bố `/api/v1/health`. Khi cần xem metrics tại máy chạy JVM, bật `BACKEND_JMX_METRICS_ENABLED=true` và dùng JMX cục bộ. Cấu hình này không bật JMX từ xa.
- Dùng `http.server.requests` để xem lưu lượng, độ trễ theo mẫu route và trạng thái HTTP. Lọc `POST /api/v1/me/orders` với mã `409` để theo dõi xung đột checkout.
- Dùng `pharmacy.prescription.read.fallback` để đếm lượt đọc ảnh đơn không thành công, tách theo lỗi gọi và phản hồi không hợp lệ.
- Dùng `pharmacy.intake.fallback` để đếm lượt hỏi đáp chuyển sang phương án dự phòng do lỗi gọi hoặc phản hồi không hợp lệ. `pharmacy.outbox.projection.lag` ghi thời gian từ lúc tạo sự kiện đến khi xử lý thành công. `pharmacy.outbox.projection.errors` đếm lượt worker lỗi.
- Kiểm tra p95 bằng kịch bản tải hoặc bằng hệ thống thu thập histogram đã cấu hình. Đo mức sẵn sàng và diễn tập khôi phục trong môi trường dành riêng cho kiểm thử vận hành.
