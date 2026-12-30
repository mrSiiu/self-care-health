# Luồng vận hành nhà thuốc tham khảo từ FPT Long Châu

Nguồn khởi điểm là [Gemini Notebook — Công nghệ AI trong y tế năm 2026](https://notebook.google.com/notebook/89dd05b4-821f-4afd-80c6-682a58a7e293), đặc biệt báo cáo **Luồng nghiệp vụ hệ thống Nhà thuốc FPT Long Châu**. Bảng dưới tóm tắt các hành trình có căn cứ từ nguồn công khai. Phần tiếp theo chuyển các hành trình đó thành luồng đề xuất cho Trạm Thuốc Xa Nhà.

## 1. Các luồng quan sát được

| Luồng | Vai trò và điểm bắt đầu | Các bước và kết quả |
| --- | --- | --- |
| Tra cứu và phân nhánh | Khách tìm sản phẩm trên web/app | Tìm → xem chi tiết → chọn mua đối với sản phẩm được bán online, hoặc mở kênh tư vấn với sản phẩm chỉ được tham khảo. [Quy chế giao dịch](https://nhathuoclongchau.com.vn/chinh-sach/tos) |
| Đặt OTC trực tuyến | Khách đã chọn hàng đủ điều kiện | Chọn số lượng → mở giỏ → điền thông tin → chọn giao hoặc nhận tại nhà thuốc và cách thanh toán → xác nhận → nhận hàng. [Quy chế giao dịch](https://nhathuoclongchau.com.vn/chinh-sach/tos) |
| Gửi đơn ETC và tư vấn | Khách có đơn thuốc và cần được hỗ trợ | Gửi thông tin và ảnh đơn → dược sĩ liên hệ tư vấn → khách đến nhà thuốc với đơn hợp lệ để hoàn tất giao dịch. [Giới thiệu tính năng gửi đơn](https://nhathuoclongchau.com.vn/bai-viet/nha-thuoc-fpt-long-chau-ra-mat-ung-dung-website-moi-va-ung-dung-mua-thuoc-truc-tuyen-49157.html), [Chính sách giao hàng](https://nhathuoclongchau.com.vn/chinh-sach/chinh-sach-giao-hang) |
| Xác nhận đơn và thanh toán | Khách hoàn tất biểu mẫu đặt hàng | Xác thực thông tin qua kênh được công bố → xử lý thanh toán khi nhận, tại quầy hoặc trực tuyến tùy lựa chọn → chuyển đơn cho điểm thực hiện. [Quy trình thanh toán](https://nhathuoclongchau.com.vn/chinh-sach/tos) |
| Giao hàng và nhận tại quầy | Đơn bán đã được tiếp nhận | Giao tới địa chỉ hoặc chuẩn bị tại nhà thuốc đã chọn → cập nhật trạng thái → bàn giao cho khách. Long Châu cũng mô tả ứng dụng giao nhận riêng dùng cho đội ngũ giao hàng. [Chính sách giao hàng](https://nhathuoclongchau.com.vn/chinh-sach/chinh-sach-giao-hang), [Công nghệ hóa chuỗi bán lẻ](https://nhathuoclongchau.com.vn/bai-viet/fpt-long-chau-cong-nghe-hoa-chuoi-ban-le-but-pha-gioi-han-nha-thuoc-truyen-thong-67450.html) |
| Kho tổng và bổ sung hàng | Kho tổng, nhà cung cấp và chi nhánh | Theo dõi nhập và luân chuyển hàng → tổng hợp yêu cầu soạn → kiểm đếm hàng thực tế → điều phối tới nhà thuốc. Long Châu công bố IMS/RWM cho kho, MRP cho theo dõi tồn và dùng AI hỗ trợ lộ trình soạn. [Hạ tầng kho vận](https://nhathuoclongchau.com.vn/bai-viet/bi-quyet-mo-coi-than-toc-cua-fpt-long-chau.html), [Công nghệ hóa chuỗi bán lẻ](https://nhathuoclongchau.com.vn/bai-viet/fpt-long-chau-cong-nghe-hoa-chuoi-ban-le-but-pha-gioi-han-nha-thuoc-truyen-thong-67450.html) |
| Phục vụ tại điểm bán | Dược sĩ tại chi nhánh tiếp nhận khách | Tìm sản phẩm và hỗ trợ khách → hoàn tất giao dịch tại điểm bán. Long Châu mô tả RSA/mRSA hỗ trợ tra cứu và bán hàng trên máy tính hoặc thiết bị di động. [Công nghệ hóa chuỗi bán lẻ](https://nhathuoclongchau.com.vn/bai-viet/fpt-long-chau-cong-nghe-hoa-chuoi-ban-le-but-pha-gioi-han-nha-thuoc-truyen-thong-67450.html) |
| Đọc đơn và tạo lịch nhắc | Người dùng mở tiện ích nhắc thuốc | Chụp/tải ảnh hoặc nhập tay → hệ thống đọc ảnh khi có ảnh → khách kiểm tra, chỉnh dữ liệu → chọn giờ nhắc → lưu và theo dõi lịch. [Hướng dẫn nhắc uống thuốc](https://nhathuoclongchau.com.vn/bai-viet/huong-dan-su-dung-tinh-nang-nhac-uong-thuoc-tren-ung-dung-long-chau.html) |
| Khiếu nại, đổi trả và hoàn tiền | Khách phản ánh giao dịch hoặc tư vấn | Tiếp nhận → xác minh và thu thập chứng từ cần thiết → phân công xử lý → thông báo kết quả hoặc hoàn tiền nếu đủ điều kiện. [Quy trình xử lý phản ánh và khiếu nại](https://nhathuoclongchau.com.vn/chinh-sach/quy-trinh-tiep-nhan-va-giai-quyet-phan-anh-yeu-cau-khieu-nai) |
| Kênh VNeID | Người dùng mở dịch vụ từ VNeID | Người dùng đi qua kênh kết nối với Long Châu để sử dụng dịch vụ. Tài liệu công khai mô tả điểm kết nối; phần hợp đồng dữ liệu và truy xuất nội bộ cần được xác nhận riêng nếu dự án muốn áp dụng. [Thông báo kết nối VNeID](https://nhathuoclongchau.com.vn/bai-viet/tu-01-01-2025-co-the-dung-v-ne-id-de-mua-thuoc-truc-tuyen-tu-fpt-long-chau.html) |
| Đào tạo nội bộ | Dược sĩ tham gia chương trình của chuỗi | Tiếp cận tài liệu và thực hành trên các công cụ đào tạo. Long Châu nêu AI Mentor, e-learning và virtual pharmacy. [Hạ tầng vận hành và đào tạo](https://nhathuoclongchau.com.vn/bai-viet/bi-quyet-mo-coi-than-toc-cua-fpt-long-chau.html) |

## 2. Luồng đề xuất cho Trạm Thuốc Xa Nhà

```mermaid
flowchart LR
    A[Tra cứu và xem sản phẩm] --> B{Loại thuốc}
    B -->|OTC| C{Đã có dòng được duyệt?}
    C -->|Chưa| D[Tư vấn và gửi phiếu duyệt]
    D --> C
    C -->|Có| E[Chọn quy cách và thêm vào giỏ]
    E --> F[Xác nhận đơn OTC]
    B -->|ETC| G[Gửi ảnh và xác nhận hồ sơ]
    G --> H[Dược sĩ đối chiếu]
    H -->|Duyệt| I[Đề xuất giữ tại quầy]
    H -->|Từ chối hoặc khuyên đi khám| J[Trả kết quả cho khách]
    I --> K[Khách chọn chi nhánh và xác nhận giữ]
    F --> L[Giữ tồn theo lô]
    K --> L
    L --> M[Soạn và đối chiếu hàng]
    M --> N[Giao OTC hoặc bàn giao tại quầy]
```

| Luồng ứng dụng | Bàn giao giữa các vai trò | Trạng thái và ngoại lệ cần xử lý |
| --- | --- | --- |
| OTC | Khách → dược sĩ nếu cần phiếu → checkout → nhân viên chi nhánh | OTC vẫn cần dòng đơn hoặc phiếu đã duyệt theo L1. Khi giá, quy cách, tồn hoặc quyền mua thay đổi, khách xem lại trước khi xác nhận. |
| ETC | Khách → hàng chờ → dược sĩ đang giữ quyền duyệt → khách xác nhận giữ → nhân viên quầy | `CHO_XAC_NHAN → CHO_DUYET → DA_DUYET / TU_CHOI / KHUYEN_DI_KHAM`. Đề xuất giữ có vòng đời riêng. Kiểm tra lại hiệu lực đơn khi khách xác nhận. ETC giữ, nhận và thanh toán tại quầy. |
| Giỏ hỗn hợp | Giỏ OTC và yêu cầu ETC hiển thị trên cùng trang | Đơn ETC đang chờ nằm ngoài tổng tiền. Mỗi lượt xác nhận gắn với đơn/phiếu, chi nhánh và phương thức tương ứng. |
| Kho và giao nhận | Checkout → kho chi nhánh → nhân viên soạn → quầy hoặc giao vận | Giữ tồn theo FEFO trong giao dịch đặt. Soạn theo lô đã phân bổ. Nếu thiếu tồn, báo lỗi và không tạo đơn một phần. Hủy hợp lệ hoàn tồn đúng lô. |
| AI hỏi đáp và nhắc thuốc | Khách → hỏi đáp có cấu trúc → xem trước tóm tắt → đồng ý chuyển dược sĩ nếu cần | Phiên hỏi đáp tách khỏi checkout. Nếu có OCR, khách kiểm tra bản nháp trước khi lập lịch. AI hỗ trợ thu thập, tóm tắt và chuyển tiếp, còn quyết định chuyên môn thuộc người có trách nhiệm. |
| Vận hành mở rộng | Nhân viên hỗ trợ, kho tổng, giao vận và đối tác định danh | Đổi trả/hoàn tiền, chuyển kho, theo dõi vận đơn, thông báo qua kênh ngoài và VNeID cần đặc tả quyền, vòng đời, API và tích hợp riêng. |

Các bước kiểm tra quyền duyệt, giữ tồn, xác nhận thanh toán và hình thức nhận thuộc backend. Thiết kế giao diện và mô hình CSDL của dự án nằm trong [pattern frontend](../frontend/dual-track-conversion-pattern.md), [pattern backend](../backend/dual-track-conversion-pattern.md) và [thiết kế cơ sở dữ liệu](pharmacy-database-design.md).
