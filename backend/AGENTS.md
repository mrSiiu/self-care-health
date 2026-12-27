# Backend

- Giữ Spring Boot modular monolith. Thêm module theo nghiệp vụ khi triển khai, đặt controller tại biên API /api/v1, đặt bất biến và giao dịch ở tầng nghiệp vụ.
- PostgreSQL và MinIO ở sau backend. Ảnh đơn thuốc thuộc bucket riêng tư, chỉ cấp quyền theo người dùng và mục đích.
- Đặt kiểm tra quyền sở hữu, vai trò dược sĩ, phiên bản đơn được duyệt và tồn kho trước khi xác nhận đơn. Retry checkout phải trả lại kết quả cũ với cùng khóa và cùng yêu cầu.
- Gọi ai/ qua mạng nội bộ, giới hạn timeout, kiểm tra JSON theo hợp đồng. Khi AI lỗi, giữ lối chuyển nhân viên. Không gắn tính sẵn sàng của catalog vào AI.
- Chạy ./mvnw test với JDK 21 và Docker cho Testcontainers.
