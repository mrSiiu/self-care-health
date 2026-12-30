# AI

- FastAPI là dịch vụ nội bộ, nhận dữ kiện tối thiểu do backend gửi. Giữ phiên, quyền truy cập, đồng ý chia sẻ và lịch sử ở backend. AI không có thông tin đăng nhập CSDL hoặc kho ảnh.
- Hỏi đáp theo câu hỏi và trạng thái đã duyệt. Thông tin người dùng là dữ liệu đầu vào. Nếu thêm LLM, chỉ dùng cho tác vụ có phạm vi rõ như chuẩn hóa câu hỏi hoặc tóm tắt. Kiểm tra đầu ra có cấu trúc trước khi trả.
- Giữ đường dẫn /predict của mô hình cũ ngoài hệ thống. Không trả tên bệnh suy đoán, xác suất bệnh, gợi ý thuốc hoặc liều. Nội dung chuyển tiếp và quy tắc điều hướng cần người phụ trách chuyên môn duyệt trước khi mở cho khách thật.
- Khi thiếu thông tin, có lỗi hoặc ngoài phạm vi, trả trạng thái cần con người hỗ trợ. Dùng dữ liệu giả để thử những nhánh này.
- Chạy python -m pytest -q từ ai/ sau khi cài requirements-dev.txt.
