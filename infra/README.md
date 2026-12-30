# Chạy hệ thống

Từ gốc repo, sao chép .env.example thành .env và điền hai mật khẩu. Cấu hình Compose này phục vụ phát triển và demo.

```sh
docker compose --env-file .env -f infra/compose.yml up -d --build --wait
docker compose --env-file .env -f infra/compose.yml ps
```

Mở http://localhost:3000 hoặc dùng FRONTEND_PORT đã đặt. Thêm `-f infra/compose.dev.yml` sau file cơ sở để truy cập các cổng nội bộ qua 127.0.0.1. Biến `ML_PORT` vẫn cấu hình cổng phát triển của AI.

Dừng bằng `docker compose --env-file .env -f infra/compose.yml down`. Giữ volume `pgdata` và `miniodata` để bảo toàn dữ liệu. Tên project `tram-thuoc-xa-nha` giữ nguyên từ cấu hình cũ.

## Nạp dữ liệu demo

Cần hệ thống đang chạy bằng Docker Compose trên máy này. Từ gốc repo:

```powershell
powershell -ExecutionPolicy Bypass -File .\infra\seed-demo.ps1
```

Script làm bốn việc:

1. Chép `data/dav/import-dav.sql` và `data/dav/seed-dev-branches.sql` vào container bằng `docker compose cp`, chạy `psql -f` với UTF-8, rồi xóa bản chép.
2. Đăng ký bốn tài khoản `khachhang`, `duocsi`, `bacsi`, `quantri` (đuôi `@demo.example`) qua API.
3. Chạy `infra/seed-demo.sql` để đặt vai trò, `da_xac_minh` và cấp đủ năm quyền ở ba chi nhánh mẫu cho dược sĩ.
4. Đăng nhập lại để kiểm tra vai trò.

**Mật khẩu** lấy từ biến môi trường, rồi `.env`, cuối cùng là hỏi khi chạy: `DEMO_CUSTOMER_PASSWORD`, `DEMO_PHARMACIST_PASSWORD`, `DEMO_DOCTOR_PASSWORD`, `DEMO_ADMIN_PASSWORD`. Mỗi mật khẩu từ 8 ký tự và không quá 72 byte.

**Chạy lại** không tạo trùng và giữ nguyên tồn kho đã thay đổi. Script không đổi mật khẩu tài khoản đã có: nếu mật khẩu khác lần đầu, script dừng và báo lỗi.

**Chỉ dùng cho localhost.** Script từ chối địa chỉ khác và Docker trỏ tới máy khác. Mặc định gọi API qua trang web ở `FRONTEND_PORT`. Muốn gọi thẳng backend hoặc dùng project khác:

```powershell
powershell -ExecutionPolicy Bypass -File .\infra\seed-demo.ps1 -ApiUrl http://localhost:8080 -Project tram-thuoc-xa-nha
```

Dữ liệu demo không nằm trong Flyway. Tài khoản quản trị demo có toàn quyền, không dùng script này cho hệ thống thật. Script không dùng được với `dev-local.ps1`, vì cách đó không có container PostgreSQL.

## Chạy local trên Windows không cần Docker

Nếu máy chưa cài Docker Desktop nhưng đã có JDK 21 (`%TEMP%\health-jdk21`), PostgreSQL 16 nhúng (`%TEMP%\health-postgres16`), và `ai\.venv`, có thể chạy trọn bộ bằng một lệnh PowerShell:

```powershell
.\infra\dev-local.ps1
```

Script tự bật PostgreSQL 16 (`5434`), kho S3 giả lập (`9000`, nếu có `moto_server`), AI FastAPI (`8000`), Backend Spring Boot (`8080`), nạp lại dữ liệu thuốc DAV chính thức + chi nhánh mẫu (idempotent) và Frontend Next.js (`3000`). Tùy chọn: `-Rebuild`, `-SkipSeed`, `-SkipFrontend`.

Dừng các tiến trình do script khởi tạo:

```powershell
.\infra\dev-local.ps1 -Stop
```
