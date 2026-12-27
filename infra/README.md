# Chạy hệ thống

Từ gốc repo, sao chép .env.example thành .env và điền hai mật khẩu. Cấu hình Compose này phục vụ phát triển và demo.

```sh
docker compose --env-file .env -f infra/compose.yml up -d --build --wait
docker compose --env-file .env -f infra/compose.yml ps
```

Mở http://localhost:3000 hoặc dùng FRONTEND_PORT đã đặt. Thêm `-f infra/compose.dev.yml` sau file cơ sở để truy cập các cổng nội bộ qua 127.0.0.1. Biến `ML_PORT` vẫn cấu hình cổng phát triển của AI.

Dừng bằng `docker compose --env-file .env -f infra/compose.yml down`. Giữ volume `pgdata` và `miniodata` để bảo toàn dữ liệu. Tên project `tram-thuoc-xa-nha` giữ nguyên từ cấu hình cũ.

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
