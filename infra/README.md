# Chạy hệ thống

Từ gốc repo, sao chép .env.example thành .env và điền hai mật khẩu. Cấu hình Compose này phục vụ phát triển và demo.

```sh
docker compose --env-file .env -f infra/compose.yml up -d --build --wait
docker compose --env-file .env -f infra/compose.yml ps
```

Mở http://localhost:3000 hoặc dùng FRONTEND_PORT đã đặt. Thêm `-f infra/compose.dev.yml` sau file cơ sở để truy cập các cổng nội bộ qua 127.0.0.1. Biến `ML_PORT` vẫn cấu hình cổng phát triển của AI.

Dừng bằng `docker compose --env-file .env -f infra/compose.yml down`. Giữ volume `pgdata` và `miniodata` để bảo toàn dữ liệu. Tên project `tram-thuoc-xa-nha` giữ nguyên từ cấu hình cũ.
