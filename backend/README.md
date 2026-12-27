# Backend (Spring Boot 3, Java 21)

Backend phục vụ đăng nhập, danh mục, duyệt đơn thuốc, đặt thuốc và hỏi đáp chuyển dược sĩ. Xem [API đang có](../docs/backend-api.md).

- Package gốc `com.team.health`, chia module theo [docs/thiet-ke.md](../docs/thiet-ke.md): `identity`, `catalog`, `prescription`, `order`, `reminder`, `sharing`, `notification`, `admin`, `shared`.
- Migration ở [`src/main/resources/db/migration/`](src/main/resources/db/migration/). V6 bổ sung phiên hỏi đáp. Giữ nguyên migration đã phát hành.
- Service kiểm tra luật trước và trả 409 bằng tiếng Việt. Trigger trong CSDL là lớp chặn cuối, có test ở `LuatDonThuocTest`.

```bash
./mvnw test          # cần Docker đang chạy
```

Chạy ngoài Docker: mở cổng CSDL bằng `infra/compose.dev.yml`, đặt biến `DB_PASSWORD` rồi chạy `./mvnw spring-boot:run`.

Ảnh đơn dùng các biến `PRESCRIPTION_STORAGE_URL`, `PRESCRIPTION_STORAGE_USER`, `PRESCRIPTION_STORAGE_PASSWORD`, `PRESCRIPTION_STORAGE_BUCKET`. Trợ lý dùng `INTAKE_URL` để gọi FastAPI. Compose đã truyền cấu hình nội bộ cho cả hai.

Để chạy test khi có PostgreSQL 16 cục bộ, đặt `TEST_POSTGRES_URL`, `TEST_POSTGRES_USER` và `TEST_POSTGRES_PASSWORD` trỏ tới **cơ sở dữ liệu dành riêng cho kiểm thử**. Test ghi dữ liệu và chạy migration vào CSDL đó. Khi không có các biến này, test dùng PostgreSQL mới từ Testcontainers.
