# Dual-Track Conversion Pattern cho backend

Đặc tả thiết kế cho Spring Boot modular monolith của Trạm Thuốc Xa Nhà. Tài liệu dùng cùng [pattern frontend](../frontend/dual-track-conversion-pattern.md) và giữ [bất biến L1–L4](../docs/thiet-ke.md). Giỏ OTC, đề xuất giữ thuốc ETC từ outbox, quy đổi và FEFO đã có triển khai. Phần sự kiện mô tả cả các tích hợp mở rộng. Xem [hợp đồng API hiện hành](../docs/backend-api.md) để tích hợp với mã đang chạy.

## 1. Bốn ngữ cảnh nghiệp vụ

| Ngữ cảnh | Dữ liệu sở hữu và trách nhiệm | Ánh xạ mã hiện có |
| --- | --- | --- |
| **Catalog & Search** | Thuốc, hoạt chất, phân loại OTC/ETC, đơn vị bán, hệ số đổi và giá. Trả `prescription` cùng quy cách để UI chọn nhánh. | `catalog` có tra cứu PostgreSQL và giá danh mục. Danh mục có đơn vị bán có cấu trúc. Chỉ mục tìm kiếm riêng là phần mở rộng. |
| **Prescription & Consultation** | Đơn và phiên bản đơn, ảnh riêng tư, hàng chờ, phiên tư vấn, quyết định duyệt và các dòng được duyệt. | `prescription` và `consultation` đã có API nhận đơn, duyệt và lập phiếu OTC. Giữ MinIO sau backend. |
| **Cart & Order** | Lựa chọn của khách, đề xuất đặt theo đơn đã duyệt, báo giá và đơn đặt. | `order` đang tạo đơn từ các dòng đã duyệt. Có giỏ OTC phía máy chủ và đề xuất giữ ETC theo phiên bản. |
| **Inventory & Batch** | Lô theo chi nhánh, hạn dùng, số lượng theo đơn vị cơ sở, phân bổ và hoàn đúng lô. | Inventory thực hiện FEFO và xuất lô qua cổng ứng dụng trong cùng giao dịch với Order. |

Các ca sử dụng cần kết quả nhất quán ngay, như kiểm tra duyệt và giữ tồn ở checkout, gọi cổng của module liên quan trong cùng giao dịch PostgreSQL. Dùng sự kiện sau commit cho các cập nhật có thể đến trễ, như tạo đề xuất đặt, cập nhật chỉ mục tìm kiếm hoặc báo thay đổi cho frontend. Giữ các API, dữ liệu cũ và lớp chặn trong CSDL khi chuyển dần.

Tìm kiếm tên thuốc và hoạt chất có thể tiếp tục dùng PostgreSQL. Nếu cần Meilisearch hoặc Elasticsearch, triển khai sau cổng tìm kiếm và đồng bộ chỉ mục từ Catalog. Với từ khóa mô tả triệu chứng, điều hướng tới nội dung đã duyệt hoặc tư vấn. Kết quả tìm kiếm thuốc dựa trên tên, hoạt chất và danh mục, còn quyền mua lấy từ dữ liệu nghiệp vụ.

## 2. State Machine — Đơn thuốc và tư vấn

Giữ mã trạng thái hiện tại. Hàng chờ nhận đơn, tư vấn và đồng bộ đề xuất có trạng thái riêng để frontend hiển thị đúng tiến độ.

| Lệnh | Chuyển trạng thái đơn | Điều kiện |
| --- | --- | --- |
| Tạo hồ sơ | Khởi tạo `CHO_XAC_NHAN` theo API hiện tại | Khách đã đăng nhập và ảnh đã lưu riêng tư. Nếu có OCR nội bộ, có thể qua `DANG_DOC` trước. |
| Khách xác nhận | `CHO_XAC_NHAN → CHO_DUYET` | Đúng chủ hồ sơ, đúng phiên bản và có dòng thuốc đã xác nhận. |
| Dược sĩ nhận duyệt | Giữ trạng thái `CHO_DUYET` | Dược sĩ đã xác minh, khóa nhận duyệt còn hiệu lực. Phiên tư vấn dùng trạng thái riêng như `DANG_TU_VAN`. |
| Ra quyết định | `CHO_DUYET → DA_DUYET / TU_CHOI / KHUYEN_DI_KHAM` | Đúng người đang giữ đơn, đúng phiên bản và đủ dữ liệu cho quyết định. Từ chối hoặc khuyên đi khám phải có lý do. |
| Thu hồi | `DA_DUYET → TU_CHOI / KHUYEN_DI_KHAM` | Áp dụng quyền thu hồi hiện có, kiểm tra phiên bản và lưu lý do. Đề xuất đặt của phiên bản cũ hết hiệu lực. |

`PENDING_REVIEW` tương ứng với `CHO_DUYET` nếu cần ánh xạ tên cho UI. `CONSULTING` là trạng thái tư vấn. `CART_SYNCED` là trạng thái của đề xuất đặt. Dùng phiên bản đơn trong lệnh xác nhận và duyệt. Trả 409 khi trạng thái hoặc phiên bản đã đổi.

## 3. Split-Cart và Factory cho đề xuất đặt

- **Giỏ OTC** giữ các dòng khách đã chọn và đủ điều kiện theo L1. Mỗi dòng tham chiếu đơn hoặc phiếu đã duyệt, phiên bản duyệt, dòng thuốc và số lượng theo đơn vị bán.
- **Yêu cầu ETC đang xử lý** xuất hiện trong vùng trạng thái riêng của giỏ. Tổng tiền chỉ tính các dòng thuộc lượt xác nhận. Yêu cầu đang chờ chưa giữ tồn.
- **Đề xuất giữ thuốc** được Factory tạo từ các dòng của đúng phiên bản đơn đã duyệt. Khóa duy nhất đề xuất là `(prescriptionId, approvedVersion)`. Dược sĩ duyệt đơn, hệ thống chuẩn bị đề xuất, khách chọn chi nhánh và tự xác nhận giữ tại quầy.
- **Ghép lượt đặt** chỉ gom các dòng chung `prescriptionId`, chi nhánh, cách nhận và phương thức thanh toán. Giữ lượt ETC tại quầy riêng với lượt OTC giao hàng. Khi đơn bị thu hồi, truy vấn và checkout kiểm tra trạng thái hiện tại ngay cả khi hàng đợi chưa cập nhật đề xuất.

## 4. Specification — Điều kiện thêm dòng và checkout

Mở rộng các luật hiện có trong `CheckoutPolicy` thành các điều kiện thuần Java nhận dữ liệu đã tải ở tầng ứng dụng. Mỗi điều kiện trả mã lỗi nghiệp vụ để adapter HTTP ánh xạ cho UI.

| Điều kiện | Kiểm tra |
| --- | --- |
| Quyền trên hồ sơ | Chủ giỏ là người sở hữu đơn. Dòng thuốc thuộc đúng đơn và phiên bản được duyệt đang còn hiệu lực. |
| Phân loại và cách nhận | OTC có đơn hoặc phiếu tư vấn được duyệt. ETC có đơn bác sĩ còn hạn và chỉ nhận, thanh toán tại quầy. |
| Quy cách và định mức | Số lượng theo đơn vị bán hợp lệ. Sau quy đổi, tổng lượng đang đặt và đã dùng vẫn trong giới hạn duyệt. |
| Giá và tồn tại chi nhánh | Có giá bán hợp lệ, đủ lượng từ các lô được phép xuất và còn hạn. Backend tính tổng tiền. |

Khi thêm hoặc sửa dòng, kiểm tra quyền, phân loại và định mức. Khi checkout, kiểm tra lại tất cả trên dữ liệu đã khóa. Tạo đơn, ghi giá lúc đặt và phân bổ tồn trong một giao dịch. Giữ `Idempotency-Key` theo người dùng và nội dung yêu cầu. Gửi lại cùng nội dung trả đơn cũ. Dùng cùng khóa với nội dung khác trả 409. Đọc và ghi tồn theo thứ tự khóa ổn định để tránh bán vượt hoặc hoàn hai lần.

## 5. Unit Conversion Strategy và FEFO

Catalog định nghĩa một đơn vị cơ sở theo từng mặt hàng, ví dụ viên, chai hoặc gói. Một đơn vị bán có mã, hệ số nguyên dương và giá. Ví dụ một hộp có ba vỉ, mỗi vỉ có mười viên. Đặt hai vỉ tương ứng với 20 viên trong định mức duyệt và tồn kho. Chỉ công bố đơn vị bán mà mặt hàng hỗ trợ.

- Chuẩn hóa tồn, lượng đã duyệt và lượng đã đặt về cùng đơn vị cơ sở trước khi so sánh. Tính bằng số nguyên có kiểm tra tràn. Lưu giá, đơn vị bán, hệ số và lượng cơ sở tại thời điểm xác nhận để đơn cũ vẫn đọc và hoàn kho đúng.
- Inventory lọc lô theo mặt hàng và chi nhánh, bỏ lô hết hạn, khóa theo hạn dùng và mã lô, rồi lấy lô hết hạn sớm nhất. Ghi từng phân bổ. Nếu không đủ hàng, rollback cả lượt đặt. Hủy hợp lệ hoàn đúng lô một lần.
- Khai báo hệ số cho dữ liệu cũ dựa trên đơn vị thực tế đã ghi nhận. Nếu chưa xác định được, giữ cách bán cũ và chưa mở quy đổi cho mặt hàng đó. Khi cần đổi schema, thêm migration sau phiên bản hiện hành và giữ nguyên migration đã phát hành.

## 6. Sự kiện và hợp đồng frontend

| Sự kiện nội bộ đề xuất | Ghi cùng giao dịch với | Bên nhận |
| --- | --- | --- |
| `CatalogProductChanged` | Thay đổi danh mục | Bộ cập nhật chỉ mục tìm kiếm |
| `PrescriptionSubmitted`, `PrescriptionReviewed`, `PrescriptionRevoked` | Chuyển trạng thái đơn | Mô hình đọc trạng thái, Factory tạo hoặc vô hiệu đề xuất |
| `OrderPlaced`, `OrderCancelled` | Đặt hoặc hủy đơn và ghi phân bổ tồn | Mô hình đọc đơn, thông báo và theo dõi vận hành |

Dùng transactional outbox. Envelope chỉ mang `eventId`, loại sự kiện, mã đối tượng nội bộ, phiên bản và thời điểm. Consumer tải dữ liệu qua cổng phù hợp, chống xử lý trùng theo `eventId` và bỏ cập nhật cũ theo phiên bản. Giữ ảnh đơn, transcript và thông tin liên hệ ngoài payload sự kiện, URL, log và analytics. Lỗi gửi thông báo không làm mất kết quả nghiệp vụ.

Frontend lấy trạng thái từ API đã xác thực. API hiện có cho phép tải lại đơn thuốc và đơn đặt. Dùng `GET /api/v1/me/cart` để trả `checkoutGroups`, `pendingPrescriptions` và `assistedOffers`. Khi có SSE hoặc WebSocket, chỉ phát tín hiệu thay đổi tới phiên đã xác thực của chủ hồ sơ để frontend tải lại. SMS/Zalo cần hợp đồng và kênh vận hành riêng.

## 7. Triển khai và nghiệm thu

1. Giữ hợp đồng checkout cũ. Tách FEFO qua cổng Inventory và bổ sung kiểm thử tranh tồn, retry và hoàn đúng lô.
2. Tách các điều kiện checkout và chuẩn hóa đơn vị bán. Kiểm thử quy đổi nhiều đơn vị, số lượng bằng giới hạn, vượt giới hạn và dữ liệu cũ.
3. Bổ sung outbox và mô hình đọc giỏ. Kiểm thử sự kiện giao lặp, giao sai thứ tự, thu hồi ngay trước checkout và nhiều đơn trong cùng giỏ.
4. Nối thẻ sản phẩm, PDP và giỏ với trạng thái backend. Kiểm thử OTC chưa duyệt, đơn không thuộc người dùng, phiên bản cũ, ETC giao hàng hoặc thanh toán online, cùng trường hợp giữ ETC ở quầy.
5. Chạy kiểm thử backend trên PostgreSQL 16 và `npm run check` khi nối frontend.
