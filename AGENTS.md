# Quy tắc làm việc trong repo

Đọc [kiến trúc](docs/architecture.md) và AGENTS.md gần tệp cần sửa. [Thiết kế nghiệp vụ hiện có](docs/thiet-ke.md) mô tả luồng đơn thuốc và các bất biến đã có trong CSDL.

- frontend/ sở hữu giao diện, backend/ sở hữu nghiệp vụ và dữ liệu, ai/ sở hữu xử lý AI nội bộ, infra/ sở hữu cấu hình chạy. Giữ một repo và một pull request cho thay đổi xuyên tầng.
- Tham khảo hành trình mua hàng của nhà thuốc trực tuyến và cách hỏi đáp thích ứng của Ada. Dùng thương hiệu, bố cục, nội dung và tài sản riêng.
- Khi thêm tính năng đổi trạng thái, nối từ giao diện tới API và kiểm tra quyền cùng trạng thái ở backend. Quyền mua, giá bán, tồn kho, duyệt đơn và tổng tiền do backend xác định. Mock phải có nhãn demo.
- Đơn thuốc cần đúng người sở hữu và phải qua bước dược sĩ duyệt theo nghiệp vụ hiện có. Giữ kiểm tra ở cả backend và CSDL. Tạo migration mới sau V5, giữ nguyên migration đã phát hành.
- AI phục vụ thu thập thông tin, tóm tắt và chuyển tiếp. Giữ quyết định chuyên môn ở người có trách nhiệm. Cấm AI chẩn đoán, kê đơn, đề xuất thuốc/liều hoặc tự thêm hàng vào giỏ.
- Chatbot và checkout là hai luồng độc lập. Không đưa transcript, ảnh đơn và định danh vào URL, log, analytics, fixtures hoặc nhà cung cấp AI bên ngoài mặc định. Chỉ dùng dữ liệu giả trong CI.
- archive/ddxplus/ là mã lịch sử. Không import, build hoặc triển khai archive trong hệ thống hiện hành.
- Chạy các kiểm tra liên quan trong CI và báo những bước chưa chạy. Phát triển trên nhánh tính năng, dùng PR để rà soát thay đổi; giữ bí mật ngoài Git.
