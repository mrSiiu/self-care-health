# Backend

- Giữ Spring Boot modular monolith. Thêm module theo nghiệp vụ khi triển khai, đặt controller tại biên API /api/v1, đặt bất biến và giao dịch ở tầng nghiệp vụ.
- PostgreSQL và MinIO ở sau backend. Ảnh đơn thuốc thuộc bucket riêng tư, chỉ cấp quyền theo người dùng và mục đích.
- Đặt kiểm tra quyền sở hữu, vai trò dược sĩ, phiên bản đơn được duyệt và tồn kho trước khi xác nhận đơn. Retry checkout phải trả lại kết quả cũ với cùng khóa và cùng yêu cầu.
- Gọi ai/ qua mạng nội bộ, giới hạn timeout, kiểm tra JSON theo hợp đồng. Khi AI lỗi, giữ lối chuyển nhân viên. Không gắn tính sẵn sàng của catalog vào AI.
- Chạy ./mvnw test với JDK 21 và Docker cho Testcontainers.

## Luồng mua thuốc hai nhánh

- Trước khi sửa danh mục, tìm kiếm, đơn thuốc, tư vấn, giỏ, đặt thuốc hoặc tồn kho, đọc [pattern backend](dual-track-conversion-pattern.md) và [hợp đồng API hiện hành](../docs/backend-api.md). Đối chiếu [pattern frontend](../frontend/dual-track-conversion-pattern.md) khi thay đổi dữ liệu phân nhánh, trạng thái hoặc hợp đồng checkout.
- Giữ ranh giới Catalog & Search, Prescription & Consultation, Cart & Order và Inventory & Batch trong modular monolith. Đặt quy tắc thuần Java ở tầng domain, điều phối và giao dịch ở application, HTTP và lưu trữ ở adapter. Tra cứu theo tên thuốc, hoạt chất và danh mục. Với từ khóa triệu chứng, dẫn đến nội dung đã duyệt hoặc tư vấn.
- Khi chuyển trạng thái đơn, kiểm tra đúng quyền, trạng thái nguồn, phiên bản và quyền nhận duyệt theo thao tác. Giữ mã trạng thái hiện có và tách tình trạng tư vấn, đồng bộ đề xuất khỏi trạng thái duyệt đơn. Đơn hết hạn hoặc bị thu hồi phải mất quyền đặt ngay, kể cả khi đề xuất cũ còn hiển thị.
- Chỉ thêm OTC khi có dòng đơn hoặc phiếu đã duyệt và còn định mức. ETC cần đơn bác sĩ còn hạn, chỉ giữ, nhận và thanh toán tại quầy. Giữ yêu cầu ETC đang chờ ngoài tổng tiền. Khi triển khai Factory tạo đề xuất, dùng đúng phiên bản duyệt, tạo tối đa một đề xuất cho mỗi cặp đơn và phiên bản, rồi để khách xác nhận. Mỗi lượt checkout dùng cùng đơn, chi nhánh, cách nhận và phương thức thanh toán.
- Dùng các điều kiện Specification cho quyền sở hữu, phiên bản duyệt, định mức và hình thức nhận. Kiểm tra khi thêm hoặc sửa dòng, rồi kiểm tra lại trên dữ liệu đã khóa ở checkout. Backend tính giá và tổng tiền. Giữ kiểm tra quyền mua, giữ tồn và tạo đơn trong một giao dịch. Giữ các bất biến ở CSDL, tạo migration mới sau phiên bản hiện hành và bảo toàn migration đã phát hành.
- Khi triển khai quy đổi, dùng đơn vị cơ sở của từng mặt hàng và hệ số nguyên dương từ Catalog. Lưu hệ số và giá lúc đặt. Giữ tồn theo FEFO tại chi nhánh, bỏ lô hết hạn, ghi rõ lượng lấy từ từng lô và hoàn đúng lô một lần khi hủy hợp lệ.
- Khi bổ sung sự kiện cho chỉ mục, đề xuất hoặc thông báo, ghi transactional outbox trong giao dịch nghiệp vụ và xử lý sau commit. Consumer chống xử lý trùng theo mã sự kiện, kiểm tra phiên bản và dùng payload tối thiểu. Giữ ảnh đơn, transcript và thông tin liên hệ ngoài payload sự kiện, URL, log, analytics và fixtures.

Khi rà soát thay đổi, dùng tiêu chí nghiệm thu trong pattern cho phần đã sửa. Báo các bước kiểm thử chưa chạy.

## Yêu cầu phi chức năng

- Đối chiếu [Non-Functional Requirements](../docs/non-functional-requirements.md) trước khi thay đổi xác thực, luồng dữ liệu nhạy cảm, checkout, lưu trữ hoặc tích hợp nội bộ. Phân biệt yêu cầu đã có kiểm thử với ngưỡng vận hành đề xuất.
- Giữ metrics ngoài HTTP công khai. Với metrics và log, dùng tên route mẫu, trạng thái HTTP, mã lỗi hữu hạn và mã yêu cầu kỹ thuật. Tránh đặt đường dẫn thô, ảnh đơn, nội dung hỏi đáp, token và dữ liệu liên hệ trong nhãn metrics hoặc log.
- Khi sửa checkout hoặc phân bổ tồn, kiểm tra rollback, retry và tranh tồn bằng dữ liệu giả trên PostgreSQL. Nếu thay đổi giới hạn thời gian hoặc cơ chế fallback AI, kiểm tra cả tình huống dịch vụ chậm hoặc lỗi.
