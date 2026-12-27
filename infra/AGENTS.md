# Hạ tầng

- compose.yml là cấu hình chạy từ gốc repo với docker compose --env-file .env -f infra/compose.yml. compose.dev.yml là lớp ghi đè cho phát triển.
- Chỉ frontend xuất cổng ở cấu hình cơ sở. Cổng bổ sung khi phát triển bind vào 127.0.0.1. Giữ AI tách khỏi mạng dữ liệu.
- Giữ tên project và volume hiện có để bảo toàn dữ liệu. Không xóa volume trong thao tác xác minh.
- Kiểm tra cả hai cấu hình Compose. CI kiểm tra PR và main, không triển khai hay nạp bí mật sản xuất.
