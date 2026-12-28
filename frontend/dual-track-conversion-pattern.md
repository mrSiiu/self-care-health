# Dual-Track Conversion Pattern

Đặc tả frontend cho **Trạm Thuốc Xa Nhà**. Thẻ sản phẩm và trang chi tiết sản phẩm (PDP) dùng hai nhánh hành động. Thuốc không kê đơn (OTC) cho khách tự đặt sau khi có dòng thuốc được duyệt. Thuốc kê đơn (ETC) dẫn khách đến gửi đơn hoặc giữ thuốc tại quầy nếu đã đủ điều kiện.

## 1. Điểm phân nhánh

Dùng trường `prescription` trong dữ liệu danh mục API để xác định nhánh. Dùng trạng thái quyền mua để chọn CTA. Thẻ sản phẩm và PDP dùng cùng bảng quyết định.

| Trạng thái | Thẻ sản phẩm và PDP | CTA chính |
| --- | --- | --- |
| OTC, chưa đăng nhập | Hiện giá và quy cách khi có dữ liệu | **Đăng nhập để tiếp tục** |
| OTC, chưa có dòng được duyệt | Hiện giá và quy cách khi có dữ liệu | **Gặp dược sĩ** |
| OTC, có dòng được duyệt và còn số lượng | Hiện giá và quy cách do backend cung cấp | **Chọn mua** trên thẻ, **Thêm vào giỏ** trên PDP |
| ETC, chưa có đơn hợp lệ | Hiện nhãn **Thuốc kê đơn** và thông điệp **Liên hệ dược sĩ** | **Gửi đơn thuốc**, yêu cầu đăng nhập trước khi gửi |
| ETC, đơn đang chờ xử lý | Hiện nhãn **Thuốc kê đơn** và trạng thái đơn | **Xem trạng thái đơn** |
| ETC, có dòng được duyệt từ đơn bác sĩ còn hạn và còn số lượng | Hiện nhãn **Thuốc kê đơn** và **Nhận tại nhà thuốc** | **Giữ tại nhà thuốc** |
| ETC, đơn hết hạn hoặc bị từ chối | Hiển thị trạng thái và lý do đã được phép xem | **Xem đơn** hoặc **Gửi đơn mới** |

Nhãn ETC có chữ đọc được và dùng màu cảnh báo theo hệ nhận diện. Hiển thị tổng tiền giữ thuốc khi backend trả giá ở bước xác nhận. Khi quyền mua chưa tải xong, giữ CTA mua ở trạng thái chờ. Khi tải thất bại, cho thử lại hoặc mở luồng tư vấn phù hợp. Phân biệt **Hết hàng** với **Đã dùng hết số lượng được duyệt** nếu API cho biết nguyên nhân.

## 2. Nhánh OTC — Chọn mua và xác nhận

1. Khách chọn mặt hàng và số lượng trong giới hạn của dòng đơn hoặc phiếu đã duyệt. Hiển thị quy cách hiện có trong danh mục. Bộ chọn Hộp/Vỉ/Viên cần dữ liệu biến thể và giá tương ứng từ backend.
2. Cập nhật mini-cart sau khi thao tác chọn mua thành công. Trong chế độ API hiện tại, dùng dòng thuốc đã duyệt để tạo lựa chọn đặt thuốc. Khi thiếu phiếu, dẫn đến tư vấn dược sĩ.
3. Khách chọn chi nhánh và cách nhận. Hiện trường địa chỉ khi chọn giao hàng. Backend kiểm tra lại quyền mua, giá và tồn khi xác nhận. Hiển thị mã đơn và trạng thái sau khi API trả thành công.

## 3. Nhánh ETC — Gửi đơn và giữ thuốc

1. **Mở drawer từ thẻ hoặc PDP.** Hiện tên thuốc đang xem, tiêu đề **Gửi đơn thuốc** và khu vực tải ảnh. Tên thuốc là ngữ cảnh của giao diện. Nội dung duyệt lấy từ hồ sơ và các dòng đơn đã xác nhận. Trên điện thoại, dùng drawer toàn chiều cao hoặc trang gửi đơn hiện có.
2. **Đăng nhập và gửi ảnh.** Cho chọn ảnh từ thư viện hoặc dùng camera khi thiết bị hỗ trợ. API hiện nhận một ảnh JPEG hoặc PNG tối đa 5 MB. Cho xem trước, thay ảnh và thử gửi lại nếu lỗi. Sau khi tải thành công, đưa khách đến bước nhập hoặc kiểm tra dòng thuốc rồi xác nhận gửi dược sĩ.
3. **Xác nhận đã gửi.** Hiện mã tham chiếu, trạng thái thực tế và nút **Xem đơn thuốc**. Phân biệt **Chờ bạn xác nhận** và **Đang chờ dược sĩ duyệt**. Chỉ hiển thị thời gian phản hồi nếu có cam kết vận hành được xác nhận.
4. **Duyệt và giữ thuốc.** Khi dược sĩ duyệt đúng phiên bản, tải lại các dòng được duyệt kèm số lượng. Khách chọn chi nhánh, xác nhận giữ và chuẩn bị đơn gốc để đối chiếu. Cách nhận và thanh toán của ETC đều tại quầy.

Drawer đưa focus vào tiêu đề hoặc trường đầu tiên khi mở, hỗ trợ Escape và trả focus về CTA khi đóng. Đặt lỗi ngay cạnh trường liên quan và thông báo tiến trình tải lên bằng vùng trạng thái đọc được với trình đọc màn hình.

## 4. Giỏ hỗn hợp — Tách luồng xác nhận

| Khu vực | Nội dung | Hành động |
| --- | --- | --- |
| **Giỏ mua hàng** | Dòng OTC đủ điều kiện và tổng của lượt đặt tương ứng | **Tiến hành đặt thuốc** |
| **Đơn thuốc đang xử lý** | Thẻ trạng thái của yêu cầu ETC đang chờ khách xác nhận hoặc đang chờ dược sĩ | **Xem đơn thuốc** |
| **Thuốc sẵn sàng giữ tại quầy** | Dòng ETC đã duyệt, còn hạn và có thể giữ | **Giữ tại nhà thuốc** |

Thẻ yêu cầu đang xử lý đứng riêng phía trên giỏ. Chỉ tính dòng đủ điều kiện vào lượt đặt đang xác nhận. Đơn đặt dùng một `prescriptionId`, một `branchId` và một phương thức nhận/thanh toán. Khi các dòng thuộc nhiều đơn hoặc cần cách nhận khác nhau, trình bày lượt xác nhận riêng. Khi checkout báo xung đột, tải lại dữ liệu, giữ các lựa chọn còn dùng được và đưa khách về dòng cần xem lại.

## 5. Tích hợp vào frontend

- Thẻ và PDP nằm ở [`features/medicines`](src/features/medicines/). Dùng chung cách chọn nhãn và CTA theo bảng quyết định. Logic trong [`store/rules.ts`](src/store/rules.ts) phục vụ chế độ demo và cần có nhãn **Dữ liệu minh họa**.
- Gửi, xác nhận và xem trạng thái dùng [`features/prescriptions`](src/features/prescriptions/). Giỏ, mini-cart và checkout dùng [`features/orders`](src/features/orders/).
- Dùng [`lib/api-client.ts`](src/lib/api-client.ts) để đọc danh mục, tải ảnh, lấy đơn và đặt thuốc. Khi gửi lại cùng một lượt checkout do gián đoạn, dùng lại khóa idempotency cho cùng nội dung. Giá, tồn, quyền mua và tổng tiền được xác nhận ở backend. Tách các thao tác giỏ và checkout khỏi trợ lý hỏi đáp. Ảnh đơn, thông tin liên hệ và nội dung tư vấn được giữ ngoài URL, log, analytics và fixtures.
- TPCN, mua OTC trước duyệt, gửi đơn không tài khoản, tải nhiều ảnh, cam kết gọi lại 15 phút và thanh toán qua SMS/Zalo là biến thể cần hợp đồng nghiệp vụ và API riêng. Phương thức thanh toán trực tuyến trong hợp đồng hiện tại chưa có cổng thu tiền.

## 6. Tiêu chí nghiệm thu

- Cùng sản phẩm và cùng trạng thái cho kết quả CTA nhất quán trên thẻ và PDP.
- OTC chưa duyệt dẫn đến tư vấn. ETC chưa duyệt, hết hạn hoặc bị thu hồi dẫn đến xem hoặc gửi đơn. ETC đủ điều kiện chỉ đi qua luồng giữ tại quầy.
- Tải ảnh lỗi có thể thử lại. Chỉ hiển thị **Đang chờ dược sĩ duyệt** sau khi khách xác nhận và backend cập nhật trạng thái.
- Yêu cầu ETC đang chờ xuất hiện ngoài tổng tiền và khách vẫn có thể xác nhận lượt đặt OTC đủ điều kiện.
- Khi backend đổi giá, hết tồn hoặc thu hồi quyền mua, giao diện hiện kết quả cập nhật trước khi khách xác nhận lại.

[Quy tắc nghiệp vụ L1–L4](../docs/thiet-ke.md) · [Hợp đồng API backend](../docs/backend-api.md)
