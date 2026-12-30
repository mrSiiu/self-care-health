# Trạm Thuốc Xa Nhà

Web nhà thuốc cho sinh viên, du học sinh và người đi làm xa nhà. Người dùng gửi ảnh đơn thuốc, tự nhập và xác nhận các dòng thuốc, dược sĩ duyệt, rồi mới đặt thuốc và nhận nhắc uống. Chức năng AI đọc ảnh đơn thuốc chưa có trong repo.

> Đồ án học tập, dùng dữ liệu minh họa. AI không gợi ý thuốc, liều hay chẩn đoán. Web không có chức năng kê đơn.

Xem [kiến trúc và lộ trình](docs/architecture.md), [thiết kế nghiệp vụ hiện có](docs/thiet-ke.md) và [quy tắc cho agent](AGENTS.md).

## Hiện có gì

- Sáu dịch vụ chạy bằng Docker Compose, CSDL 42 bảng (migration V1–V11) với các luật chặn ở tầng dữ liệu.
- Giao diện có chế độ **demo** và chế độ **API** cho danh mục, đơn thuốc, đặt thuốc và trợ lý.
- Backend có API danh mục, tài khoản, đơn thuốc, đặt thuốc và hỏi đáp chuyển tiếp. Xem [tài liệu API](docs/backend-api.md).

| Dịch vụ | Công nghệ | Mở ra ngoài |
| --- | --- | --- |
| `frontend` | Next.js, chuyển tiếp `/api/v1/*` sang backend | Có |
| `backend` | Spring Boot 3, Java 21, Flyway | Không |
| `ai` | Python FastAPI, không thấy được CSDL | Không |
| `postgres` | PostgreSQL 16 | Không |
| `minio` | Lưu ảnh đơn thuốc, bucket riêng tư | Không |
| `mailpit` | Nhận email thử | Không |

## Chạy

Cần Docker Desktop đang chạy.

1. Chép `.env.example` thành `.env`, điền `POSTGRES_PASSWORD` và `MINIO_ROOT_PASSWORD`. Cổng 3000 đang bận thì đổi `FRONTEND_PORT`.
2. Chạy:

```bash
docker compose --env-file .env -f infra/compose.yml up -d --build --wait
docker compose --env-file .env -f infra/compose.yml ps
```

3. Mở `http://localhost:<FRONTEND_PORT>`. Địa chỉ `/api/v1/health` trả `{"status":"UP"}` là web đã nối được tới backend và CSDL.

Dừng bằng `docker compose --env-file .env -f infra/compose.yml down`, dữ liệu vẫn còn. **Không thêm `-v`**, vì tùy chọn đó xóa toàn bộ CSDL và ảnh.

### Nạp dữ liệu demo

Khi hệ thống đã chạy, từ gốc repo gọi trong PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File .\infra\seed-demo.ps1
```

Script nạp danh mục thuốc, ba chi nhánh và tạo bốn tài khoản mẫu:

| Email | Vai trò | Biến mật khẩu trong `.env` |
|---|---|---|
| `khachhang@demo.example` | Khách hàng | `DEMO_CUSTOMER_PASSWORD` |
| `duocsi@demo.example` | Dược sĩ | `DEMO_PHARMACIST_PASSWORD` |
| `bacsi@demo.example` | Bác sĩ | `DEMO_DOCTOR_PASSWORD` |
| `quantri@demo.example` | Quản trị | `DEMO_ADMIN_PASSWORD` |

Mật khẩu để trống thì script hỏi khi chạy. Chạy lại không tạo trùng. Chi tiết ở [`infra/README.md`](infra/README.md#nạp-dữ-liệu-demo).

### Mở thêm cổng khi phát triển

```bash
docker compose --env-file .env -f infra/compose.yml -f infra/compose.dev.yml up -d --wait
```

Các cổng chỉ mở trên máy này: PostgreSQL 5434, MinIO 9000 và 9001, Mailpit 8026 (xem email) và 1026 (SMTP), backend 8080, `ai` 8000. Đổi cổng trong `.env`.

### Vì sao dùng image MinIO của Chainguard

[`infra/compose.yml`](infra/compose.yml) dùng `cgr.dev/chainguard/minio` thay cho `minio/minio`:

- Khi dựng dự án (12/2026), `minio/minio` trên Docker Hub và `quay.io/minio/minio` đều từ chối tải khi không đăng nhập, `dl.min.io` không còn cho tải bản chạy sẵn.
- Image của Chainguard dựng từ mã nguồn MinIO, tải được không cần tài khoản, chạy bằng người dùng không phải root và có sẵn lệnh `mc` để tạo bucket.
- Image được ghim bằng mã `sha256` nên máy nào cũng chạy đúng một bản. Muốn nâng cấp thì đổi mã này rồi chạy lại các kiểm tra.

## Kiểm tra CSDL

Đếm bảng, không tính `flyway_schema_history`. Kết quả đúng là 42:

```bash
docker compose --env-file .env -f infra/compose.yml exec postgres psql -U tram_thuoc -d tram_thuoc -c "SELECT count(*) FROM pg_tables WHERE schemaname='public' AND tablename<>'flyway_schema_history'"
```

Xem danh sách bảng (nếu đã đổi `POSTGRES_USER`, `POSTGRES_DB` thì sửa tên trong lệnh):

```bash
docker compose --env-file .env -f infra/compose.yml exec postgres psql -U tram_thuoc -d tram_thuoc -c "\dt"
```

Flyway tự chạy các tệp trong [`backend/src/main/resources/db/migration/`](backend/src/main/resources/db/migration/) khi backend khởi động. Giữ nguyên các migration đã phát hành.

## Test

Test backend chạy trên PostgreSQL 16 thật bằng Testcontainers, nên cần Docker và JDK 21 trở lên.

```bash
cd backend
./mvnw test          # Windows: .\mvnw.cmd test
```

Test quy tắc mua thuốc của giao diện:

```bash
cd frontend
npm ci
npm test
```

## Thư mục

| Thư mục | Nội dung |
| --- | --- |
| [frontend/](frontend/) | Giao diện nhà thuốc với chế độ API và demo |
| [backend/](backend/) | API, Flyway và kiểm tra luật nghiệp vụ |
| [ai/](ai/) | FastAPI nội bộ cho trợ lý hỏi đáp và xử lý đầu vào |
| [infra/](infra/) | Docker Compose và hướng dẫn chạy |
| [docs/](docs/) | Kiến trúc, luồng, API dự kiến và tài liệu nghiệp vụ |

[GitHub Actions](.github/workflows/ci.yml) kiểm tra frontend, backend, AI và cấu hình Compose khi mở PR vào main. Dịch vụ AI dùng kịch bản hỏi đáp nội bộ.
