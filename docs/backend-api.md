# API backend đang có

Tiền tố các đường dẫn là `/api/v1`. API riêng nhận `Authorization: Bearer <token>` từ đăng nhập. Token hết hạn sau một giờ và có thể thu hồi bằng đăng xuất. Người đăng ký chỉ nhận vai trò khách hàng. Tài khoản dược sĩ phải được cấp vai trò và xác minh trong dữ liệu quản trị trước khi sử dụng.

| Hành động | Đường dẫn |
| --- | --- |
| Đăng ký, đăng nhập, đăng xuất | POST /auth/register, /auth/login, /auth/logout |
| Tìm thuốc, chi tiết, điểm bán | GET /medicines?q=&prescription=&page=, /medicines/{slug}, /branches |
| Tải ảnh, xem và liệt kê đơn của mình | POST /me/prescriptions, GET /me/prescriptions, GET /me/prescriptions/{id} |
| Đọc ảnh đơn | POST /me/prescriptions/{id}/read |
| Sửa dòng và xác nhận đơn | PUT /me/prescriptions/{id}/items, POST /me/prescriptions/{id}/confirm |
| Xem ảnh đơn | GET /me/prescriptions/{id}/image hoặc GET /pharmacist/prescriptions/{id}/image sau khi nhận đơn |
| Hàng chờ, nhận đơn và quyết định | GET /pharmacist/prescriptions, POST /pharmacist/prescriptions/{id}/claim và /decision |
| Lập phiên, xem và hỏi tiếp | POST /chat/sessions, GET /chat/sessions/{id}, POST /chat/sessions/{id}/messages |
| Đồng ý chuyển tóm tắt | POST /chat/sessions/{id}/handoff |
| Hàng chờ tư vấn, nhận phiên, lập phiếu OTC | GET /pharmacist/consultations, POST /pharmacist/consultations/{id}/claim và /prescription |
| Đặt, xem, hủy đơn | POST /me/orders, GET /me/orders, GET /me/orders/{id}, POST /me/orders/{id}/cancel |

## Luồng đơn thuốc

1. Tải lên dưới dạng multipart, trường `file`. Nhận JPEG hoặc PNG tối đa 5 MB. Ảnh lưu MinIO riêng tư. Trả 202 với `status: CHO_XAC_NHAN`. Người dùng yêu cầu đọc ảnh hoặc nhập tay.
   - Đọc ảnh: gửi `{ "version": 0 }` vào `/read`. API trả 200 với `{ "result": "DA_DOC" | "KHONG_DOC_DUOC", "prescription": {...} }`, `prescription` giống API xem đơn. `DA_DOC` tăng `version` và tạo các dòng thuốc `edited: false`. Tên, số lượng hoặc trường khác không đọc được là null. Ngày kê đọc ra trong tương lai được để null.
   - `KHONG_DOC_DUOC` khi dịch vụ đọc lỗi, quá giờ, trả dữ liệu sai hoặc không có dòng nào. Đơn giữ nguyên, người dùng nhập tay hoặc thử đọc lại.
   - Trả 409 khi sai `version`, đơn không ở `CHO_XAC_NHAN`, không có ảnh, đã có dòng thuốc, đã đọc trước đó, hoặc đơn bị sửa trong lúc đọc.
2. Đọc phiên bản và gửi `{ "version": 0, "prescribedDate": "YYYY-MM-DD", "items": [{ "name": "...", "quantity": 1, "usage": "...", "dosePerTime": "1 viên", "timesPerDay": 2, "days": 5 }] }` vào API sửa dòng. `dosePerTime` (tối đa 60 ký tự), `timesPerDay` (1–24) và `days` (1–365) là tùy chọn.
   - Gửi kèm `id` của dòng (tùy chọn) để giữ `confidence` và `boundingBox`. Dòng chỉ chuyển `edited: true` khi nội dung thay đổi. Nội dung gửi lên thay toàn bộ nội dung cũ, bỏ trường tùy chọn là xóa giá trị đó. Dòng không gửi `id` là dòng nhập tay mới. `id` không thuộc đơn trả 409, `id` lặp trả 400. Kết quả đọc gốc trong CSDL không đổi.
3. Xác nhận bằng `{ "version": <phiên bản hiện tại> }`. Trả 409 nếu có dòng thiếu tên hoặc số lượng. Dược sĩ nhận đơn trong tối đa 15 phút và đọc ảnh qua API đã xác thực. Lượt xem của dược sĩ được ghi nhật ký.
4. Dược sĩ gửi `{ "version": <phiên bản hiện tại>, "status": "DA_DUYET", "items": [{ "lineId": "<uuid>", "medicineId": "<uuid>", "quantity": 1 }] }`. `TU_CHOI` và `KHUYEN_DI_KHAM` yêu cầu `reason`.
5. Khi duyệt, mỗi dòng nhận thêm `dosePerTime`, `timesPerDay`, `days`, `usage` tùy chọn để sửa cho khớp ảnh đơn. Bỏ trường hoặc gửi null thì giữ giá trị cũ. Chuỗi trống xóa `dosePerTime` hoặc `usage`. Có thay đổi thì dòng mang `edited: true` và hệ thống ghi nhật ký `SUA_CACH_DUNG_DON_THUOC`, không ghi nội dung sửa. Dược sĩ đã duyệt gửi duyệt lại nhận 409.

API xem đơn và phản hồi nhận đơn trả trong từng dòng:

| Trường | Nội dung |
| --- | --- |
| `dosePerTime`, `timesPerDay`, `days`, `usage` | Liều mỗi lần, số lần mỗi ngày, số ngày và cách dùng. Null khi chưa ghi nhận. |
| `confidence` | Độ tin cậy từ 0 đến 1 của kết quả đọc. Null khi dòng nhập tay. |
| `boundingBox` | JSON tọa độ khung chữ trên ảnh, hoặc null. |
| `edited` | Người dùng hoặc dược sĩ đã nhập hay sửa dòng. |
| `needsReview` | `true` khi `confidence` dưới 0,98. `false` khi dòng nhập tay. |

## Đặt thuốc

Gửi `Idempotency-Key: <uuid>` và JSON:

```json
{
  "prescriptionId": "<uuid>",
  "branchId": "<uuid>",
  "receipt": "TAI_QUAY",
  "payment": "TAI_QUAY",
  "items": [{"lineId": "<uuid>", "quantity": 1}]
}
```

Sử dụng khóa cũ để gửi lại cùng nội dung. Đổi nội dung với khóa cũ trả 409. Backend kiểm tra L1 và L2, tự đọc giá và giữ tồn từ lô còn hạn theo thứ tự hạn dùng. Hủy đơn hợp lệ hoàn đúng lô một lần. `ONLINE` là phương thức yêu cầu của schema hiện có. Chưa có cổng thu tiền hoặc xác nhận đã thanh toán.

## Giỏ mua thuốc hai nhánh

| Phương thức | Đường dẫn | Nội dung |
| --- | --- | --- |
| GET | /me/cart/options/{medicineId} | Trả các dòng OTC đã duyệt của khách còn số lượng theo đơn vị cơ sở. |
| POST | /me/orders/quote | Kiểm tra phiên bản, cách nhận, quyền mua và tồn cho các dòng đã chọn, trả tổng backend để người dùng xem trước. Chưa giữ tồn. |
| GET | /me/cart | Trả `checkoutGroups`, `pendingPrescriptions` và `assistedOffers` của tài khoản đang đăng nhập. |
| PUT | /me/cart/items/{lineId} | Chọn hoặc cập nhật dòng OTC đã duyệt. Gửi `prescriptionId`, `approvedVersion`, `branchId`, `receipt`, `payment`, `quantity` và tùy chọn `unitCode`. |
| DELETE | /me/cart/items/{lineId} | Bỏ dòng khỏi giỏ của mình. |
| PUT | /admin/medicines/{id}/units/{code} | Cấu hình đơn vị bán. Gửi `name`, `factor` và `price`. Chỉ khai báo hệ số khi dữ liệu đơn thuốc và tồn kho đã dùng cùng đơn vị cơ sở. |

Chi tiết thuốc trả thêm mảng `units`. Ví dụ `{"code":"VI","name":"Vỉ","factor":10,"price":9000}`. Dòng giỏ có `eligible` để cho biết còn đủ điều kiện tại thời điểm đọc. Tổng nhóm chỉ tính dòng đủ điều kiện. Đề xuất ETC tách riêng, trả phiên bản duyệt và lượng cơ sở còn lại. Sau khi nhận đề xuất, khách chọn chi nhánh và xác nhận bằng API đặt thuốc với `TAI_QUAY` cho cả cách nhận và thanh toán.

Checkout nhận thêm `approvedVersion` và `expectedTotal` ở cấp đơn, cùng `unitCode` tùy chọn trên từng dòng. Nếu cung cấp phiên bản hoặc tổng tiền mà dữ liệu đã đổi, API trả 409. Phản hồi dòng đặt lưu `unitCode`, `unitFactor`, `quantity` theo đơn vị bán và `baseQuantity` dùng cho định mức và tồn. Yêu cầu legacy bỏ các trường mới vẫn dùng quy cách và giá cơ sở.

Worker outbox chuẩn bị đề xuất từ sự kiện duyệt đã commit. API giỏ lọc trạng thái và phiên bản trực tiếp, nên đơn thu hồi mất hiệu lực ngay cả trước khi worker dọn đề xuất. Frontend có thể tải lại API giỏ để xem thay đổi.

## Hỏi đáp và chuyển tiếp

Tạo phiên và POST `{ "version": 0, "message": "..." }` vào `/messages`. Có thể gửi lượt đầu với thông điệp trống để nhận câu hỏi mở đầu. Lượt dùng nút lựa chọn gửi `choiceId` theo phản hồi trước. Backend lưu phiên bản và trạng thái từ FastAPI nội bộ, không gửi dữ liệu tới Gemini. Khi FastAPI lỗi, API trả trạng thái chuyển tiếp.

Gọi `/handoff` với `{ "version": <phiên bản hiện tại>, "consent": true }` sau khi khách xem trước tóm tắt. Backend ghi một yêu cầu vào hàng đợi tư vấn. Dược sĩ đã xác minh có thể nhận phiên và lập phiếu chứa thuốc không kê đơn. Khách vẫn phải xác nhận phiếu và phiếu đi qua hàng chờ duyệt trước khi dùng để đặt thuốc.

## Hồ sơ, tủ thuốc và lịch uống

| Phương thức | Đường dẫn | Nội dung |
| --- | --- | --- |
| GET, PUT | /me/profile | Đọc và cập nhật hồ sơ của tài khoản đang đăng nhập. PUT nhận `name`, `zone`, `allergyNote`, `conditions`. |
| GET | /me/allergies | Liệt kê dị ứng theo hoạt chất. |
| PUT, DELETE | /me/allergies/{ingredientId} | Thêm, sửa hoặc bỏ một dị ứng theo mã hoạt chất. PUT nhận `note`. |
| GET, POST | /me/cabinet | GET trả danh sách và hoạt chất trùng. POST nhận `medicineId`, `remaining`, `expiresOn`, `status`. |
| PUT, DELETE | /me/cabinet/{id} | Sửa số lượng, hạn dùng, trạng thái hoặc xóa mục của mình. |
| GET, POST | /me/addresses | Danh sách địa chỉ giao hàng và tạo địa chỉ với `recipient`, `phone`, `address`. |
| PUT, DELETE | /me/addresses/{id} | Cập nhật hoặc xóa địa chỉ thuộc tài khoản. |
| GET, POST | /me/appointments | Danh sách lịch tái khám cá nhân và lưu `place`, `date`, `note`. |
| DELETE | /me/appointments/{id} | Xóa lịch tái khám của mình. |
| GET | /me/dashboard | Liều tiếp theo của đơn `DA_DUYET`, số đơn thuốc đang xử lý, số đơn đặt đang mở và số mục tủ thuốc đang dùng. |
| POST | /me/prescriptions/{id}/schedule | Tạo lịch cho một dòng đã xác nhận, được duyệt số lượng lớn hơn 0, trong đơn `DA_DUYET`. Trả 409 kèm lý do nếu chưa đủ điều kiện. |
| GET | /me/doses?from=YYYY-MM-DD&to=YYYY-MM-DD | Xem lịch theo ngày trong múi giờ đã lưu trên lịch. Chỉ trả liều của đơn `DA_DUYET`. Mỗi liều kèm `dosePerTime` và `usage`, có thể null. |
| POST | /me/doses/{id}/taken | Ghi đã uống. Gửi lại trả thời điểm ghi nhận ban đầu. Trả 404 nếu đơn không còn `DA_DUYET`. |

Ví dụ lập lịch cho một dòng đơn. `times` nhận từ một đến sáu giờ do người dùng nhập, `start` là ngày bắt đầu theo múi giờ hồ sơ.

```json
{
  "lineId": "<uuid>",
  "start": "2027-01-10",
  "days": 3,
  "times": ["08:00", "18:30"]
}
```

Trạng thái trong tủ thuốc gồm `DANG_DUNG`, `DU_TRU` và `DA_HET`. Danh sách trùng hoạt chất dựa trên danh mục và những mục đang dùng trong tủ thuốc. Người dùng nhập lịch của mình và dược sĩ giữ quyền quyết định chuyên môn.

## Tư vấn trực tiếp, đối chiếu và bác sĩ

- `GET /me/consultations?page=0` liệt kê phiên của khách. `POST /me/consultations` mở yêu cầu tư vấn bằng `{"text":"..."}`.
- Khách và dược sĩ đã nhận phiên đọc chi tiết qua `GET /me/consultations/{id}` và `GET /pharmacist/consultations/{id}`. Hai phía gửi `{"text":"..."}` qua `POST .../{id}/messages`. Dược sĩ đóng phiên bằng `POST /pharmacist/consultations/{id}/close`.
- `POST /pharmacist/prescriptions/{id}/safety-check` nhận `version` và `medicineIds`. Dược sĩ đang giữ đơn xem các hoạt chất khớp hồ sơ dị ứng hoặc xuất hiện trong nhiều thuốc.
- `POST /pharmacist/medicine-suggestions` nhận `{"names":["Amoxicilin (Fabamox 500) 500mg"]}`, tối đa 50 tên, chỉ dành cho dược sĩ. Mỗi tên trả tối đa 5 thuốc kèm hoạt chất, hàm lượng, dạng bào chế và `match`: `DUNG_TEN_THUOC` hoặc `CUNG_HOAT_CHAT` (thuốc thay thế, cần khách đồng ý). API bỏ qua khác biệt cách viết nhưng không gợi ý thuốc khác hoạt chất, khác hàm lượng hoặc khi tên trên đơn không ghi rõ hàm lượng. Dược sĩ tự chọn, API không sửa đơn.
- Khi duyệt, dòng có số lượng lớn hơn 0 phải có thuốc đã khớp. Câu báo lỗi nêu tên các dòng còn thiếu.
- Khách mời bác sĩ đã xác minh bằng `POST /me/shares` với `doctorId`, xem danh sách bằng `GET /me/shares` và rút đồng ý bằng `DELETE /me/shares/{doctorId}`.
- Bác sĩ nhận lời mời bằng `POST /doctor/shares/{patientId}/accept`. `GET /doctor/patients` và `GET /doctor/patients/{patientId}/report` chỉ trả hồ sơ có đồng ý còn hiệu lực. Lượt đọc báo cáo được ghi nhật ký.

## Quản trị

| Phương thức | Đường dẫn | Nội dung |
| --- | --- | --- |
| GET | /admin/users?page=0 | Danh sách tài khoản. |
| PUT | /admin/users/{id}/lock | Nhận `locked`. Khóa thu hồi các phiên hiện tại của tài khoản. |
| POST, PUT | /admin/medicines, /admin/medicines/{id} | Nhận `name`, `slug`, `registrationNumber`, `dosageForm`, `packageSize`, `prescription`, `price`. |
| POST | /admin/inventory | Tạo lô với `branchId`, `medicineId`, `lot`, `expiresOn`, `quantity`. |
| PUT | /admin/inventory/{id}/quantity | Nhận `expected` và `quantity`. Trả 409 nếu tồn đã đổi. |
| PUT | /admin/orders/{id}/status | Nhận `expected` và `target`. Kiểm tra luồng tại quầy hoặc giao hàng và hỗ trợ gửi lại cùng bước. |

Đơn tại quầy đi qua `MOI → DANG_CHUAN_BI → SAN_SANG → HOAN_TAT`. Đơn giao đi qua `MOI → DANG_CHUAN_BI → DANG_GIAO → HOAN_TAT`. Khách hủy đơn qua API hủy để hoàn đúng số lượng về các lô đã giữ.

## Phạm vi triển khai

CSDL dùng migration V1–V12. Giao diện dùng API Spring Boot cho cửa hàng, hồ sơ khách, dược sĩ, bác sĩ và quản trị. Đọc ảnh trả `KHONG_DOC_DUOC` khi chưa cấu hình dịch vụ OCR. Phát hành hóa đơn cần gateway thực tế. Thông báo định kỳ, thu tiền tự động và kết nối giao vận còn ở giai đoạn thiết kế.
