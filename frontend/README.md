# Frontend Trạm Thuốc Xa Nhà

Ứng dụng Next.js gọi Spring Boot qua `/api/v1`. Danh mục, chi nhánh và số đăng ký đọc từ PostgreSQL qua API công khai. Đăng nhập, hồ sơ, giỏ hàng, tư vấn và các màn hình nghiệp vụ dùng API xác thực. Mỗi tab giữ phiên đăng nhập riêng.

## Chạy cục bộ

- Khởi động backend và các dịch vụ phụ thuộc theo [README của repo](../README.md).
- Trong `frontend/`, chạy `npm ci` rồi `npm run dev`. Frontend mặc định chuyển `/api/v1` đến `http://localhost:8080`. Đặt `BACKEND_URL` trước khi khởi động dev server hoặc trước khi build ảnh Docker nếu backend ở nơi khác.
- Tạo tài khoản khách hàng tại `/register`. Tài khoản dược sĩ, bác sĩ và quản trị viên được cấp quyền phía backend.

Danh mục DAV chỉ cung cấp dữ liệu đăng ký. Cần dữ liệu chi nhánh, giá và tồn của nhà thuốc để đặt hàng. Giao diện báo lỗi hoặc hiển thị trạng thái trống khi API chưa có dữ liệu. Dữ liệu từ phiên bản từng dùng bộ mẫu trong trình duyệt được bỏ qua khi tải ứng dụng.

## Luồng kiểm tra

1. Dùng `/medicines` hoặc `/registration-check` để mở một sản phẩm từ danh mục.
2. Gửi đơn, kiểm tra các dòng đã nhập và xác nhận cho dược sĩ ở `/submit-prescription` và `/prescriptions`.
3. Dược sĩ nhận và quyết định trong `/pharmacist`. Với thuốc không kê đơn, phiếu tư vấn cũng cần xác nhận và duyệt.
4. Đặt thuốc từ giỏ sau khi backend xác nhận điều kiện. Thuốc kê đơn đi qua đề xuất giữ tại quầy. Theo dõi đơn ở `/orders`.
5. Tạo lịch uống từ đơn đã duyệt trong ví đơn thuốc. Xem và ghi nhận liều tại `/reminders`.

Xem [hợp đồng API](../docs/backend-api.md) và [đặc tả luồng mua thuốc](dual-track-conversion-pattern.md).

## Kiểm tra mã

Chạy `npm run check` để kiểm tra kiểu, lint, Vitest và build.
