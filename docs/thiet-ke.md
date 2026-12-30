# Thiết kế để code web nhà thuốc

27 thg 12, 2026 · @DieuBac

## Quyết định thiết kế

Code theo một trục chính: **đơn thuốc → AI đọc → người dùng xác nhận → dược sĩ duyệt → giữ thuốc hoặc giao hàng → nhắc uống**. Mọi màn hình khác phục vụ trục này.

| Hạng mục | Quyết định |
| --- | --- |
| Tên web | Trạm Thuốc Xa Nhà |
| Người dùng | Sinh viên, du học sinh, người đi làm xa nhà |
| Vai trò | Người dùng, Dược sĩ, Bác sĩ, Quản trị viên |
| Frontend | Next.js (App Router), TypeScript, Tailwind CSS |
| Backend | Spring Boot 3, modular monolith |
| Dịch vụ AI | Python FastAPI, không kết nối cơ sở dữ liệu |
| Dữ liệu | PostgreSQL 16, Flyway |

Bốn luật sau phải được kiểm tra ở **backend**, không chỉ ẩn nút trên giao diện:

- **L1.** Không có đơn bác sĩ hoặc phiếu tư vấn đã duyệt thì không đặt được thuốc.
- **L2.** Thuốc kê đơn cần đơn bác sĩ, chỉ được giữ và nhận tại nhà thuốc, không thanh toán online.
- **L3.** AI không gợi ý thuốc, liều hay chẩn đoán.
- **L4.** Kết quả AI chưa được người dùng xác nhận thì không gửi duyệt. Chỉ tạo lịch uống khi đơn đã được dược sĩ duyệt, dòng thuốc đã xác nhận và số lượng duyệt lớn hơn 0.

## Phân tích web Long Châu

Long Châu là web bán lẻ có nhiều cửa vào: tìm kiếm, danh mục, dịch vụ và nội dung sức khỏe. Trạm Thuốc Xa Nhà chỉ cần một cửa chính là đơn thuốc, nên học cách phân luồng chứ không chép bố cục.

| Phần | Long Châu làm gì | Vì sao hiệu quả | Trạm Thuốc Xa Nhà |
| --- | --- | --- | --- |
| [Trang chủ](https://nhathuoclongchau.com.vn/) | Tìm bằng chữ, giọng nói, hình ảnh; có lối tắt tới mua thuốc, dược sĩ, đơn hàng, nhà thuốc | Việc hay làm chỉ cách một lần bấm | Hai nút chính: Gửi đơn thuốc, Gặp dược sĩ. Người đã đăng nhập thấy ngay liều kế tiếp |
| [Danh mục thuốc](https://nhathuoclongchau.com.vn/thuoc) | Chia theo nhóm điều trị, tra theo chữ cái, theo dược chất | Người biết tên và người chỉ biết hoạt chất đều tìm được | Tìm theo tên hoặc hoạt chất, lọc theo nhãn kê đơn |
| [Chi tiết thuốc](https://nhathuoclongchau.com.vn/thuoc/klenzit-15g-3330.html) | Thuốc cần tư vấn có nút gửi đơn và chat, kèm số đăng ký và người kiểm duyệt nội dung | Nút bấm đổi theo loại thuốc | Nút đổi theo quyền mua (bảng dưới), hiện số đăng ký |
| [Nhắc uống thuốc](https://nhathuoclongchau.com.vn/bai-viet/huong-dan-su-dung-tinh-nang-nhac-uong-thuoc-tren-ung-dung-long-chau.html) | Chụp đơn hoặc nhập tay, kiểm tra lại rồi mới hẹn giờ | Người dùng sửa được lỗi đọc | Giữ bước kiểm tra, thêm nhãn “Cần kiểm tra” cho dòng AI chưa chắc |

**Không làm theo:** flash sale, livestream, vòng quay, thực phẩm chức năng và mỹ phẩm. Các phần này phục vụ doanh số, làm loãng trang chủ và không liên quan đến AI.

**Điểm khác biệt của bạn:** thẻ trạng thái đơn luôn hiện ở trang chủ, tính trùng hoạt chất trên toàn bộ tủ thuốc, dự đoán quên liều và chia sẻ cho bác sĩ theo dõi.

**Nút mua trên trang chi tiết thuốc**

| Tình huống | Nút hiển thị |
| --- | --- |
| Chưa đăng nhập | Đăng nhập để gửi đơn |
| Thuốc kê đơn, chưa có đơn đã duyệt | Gửi đơn thuốc |
| Thuốc kê đơn, đơn đã duyệt và còn hạn | Giữ tại nhà thuốc |
| Thuốc không kê đơn, chưa được duyệt | Gặp dược sĩ |
| Thuốc không kê đơn, đã được duyệt | Thêm vào giỏ |
| Đơn quá 5 ngày | Đơn hết hạn, cần đi khám lại |

## Màn hình và route

Hệ thống làm đủ mọi màn hình dưới đây. Cột Đợt chỉ là thứ tự code: đợt 1 chạy trọn trục chính, đợt 2 thêm các chức năng còn lại.

| Đợt | Route | Màn hình | Thành phần chính | API |
| --- | --- | --- | --- | --- |
| 1 | `/` | Trang chủ | Hero, 4 bước, lối vào gửi đơn | Không |
| 1 | `/dang-nhap` | Đăng nhập, đăng ký | Form | `/auth/*` |
| 1 | `/tong-quan` | Tổng quan | Liều kế tiếp, đơn đang xử lý, cảnh báo | `GET /me/dashboard` |
| 1 | `/thuoc` | Tra cứu | Ô tìm, bộ lọc, thẻ thuốc, phân trang | `GET /medicines` |
| 1 | `/thuoc/[slug]` | Chi tiết thuốc | Hoạt chất, số đăng ký, nút mua | `GET /medicines/{slug}` |
| 1 | `/gui-don` | Gửi đơn | Tải ảnh, trạng thái đọc | `POST /me/prescriptions` |
| 1 | `/don-thuoc/[id]` | Xác nhận và theo dõi đơn | Ảnh gốc cạnh bảng, thanh trạng thái | `GET`, `PUT /me/prescriptions/{id}` |
| 1 | `/gio-hang` | Đặt thuốc | Tách nhận tại quầy và giao hàng | `POST /me/orders` |
| 1 | `/lich-nhac` | Lịch nhắc | Hôm nay, tuần, nút Đã uống | `GET /me/doses` |
| 1 | `/tu-thuoc` | Tủ thuốc | Còn lại, hạn dùng, trùng hoạt chất | `GET /me/cabinet` |
| 1 | `/duoc-si` | Hàng chờ và duyệt | Ảnh, bảng, nút duyệt | `/pharmacist/prescriptions` |
| 2 | `/tien-ich/*` | Ví đơn, số đăng ký, sắp hết | Form, đếm ngược | `/me/wallet`, `/medicines` |
| 2 | `/tu-van` | Tư vấn dược sĩ | Nhắn tin, phiếu tư vấn | `/me/consultations` |
| 2 | `/chia-se` | Bác sĩ và người thân | Mời, rút đồng ý | `/me/shares` |
| 2 | `/bac-si` | Theo dõi bệnh nhân | Danh sách, biểu đồ tuân thủ | `/doctor/patients` |
| 2 | `/quan-tri/*` | Quản trị | Tài khoản, danh mục, AI, nhật ký | `/admin/*` |

**Màn hình bổ sung**

| Đợt | Route | Màn hình | API |
| --- | --- | --- | --- |
| 1 | `/quen-mat-khau`, `/xac-thuc-email` | Lấy lại mật khẩu, xác thực email | `/auth/*` |
| 1 | `/ho-so` | Hồ sơ, dị ứng theo hoạt chất, múi giờ | `/me/profile` |
| 2 | `/the-khan-cap` | Thẻ sức khỏe khẩn cấp, mã QR, chọn mục được hiện | `/me/emergency-card` |
| 2 | `/khan-cap/[token]` | Trang người khác quét QR thấy | `/public/emergency/{token}` |
| 2 | `/thuoc-mang-di` | Danh sách thuốc song ngữ khi ra nước ngoài | `/me/travel-list` |
| 2 | `/phan-anh` | Phản ánh khi dùng thuốc | `/me/feedback` |
| 2 | `/ho-so-hanh-nghe` | Bác sĩ, dược sĩ nộp chứng chỉ | `/me/license` |

**Server Component** dùng cho trang chủ, tra cứu và chi tiết thuốc vì cần tải nhanh và tìm thấy được trên Google. **Client Component** dùng cho gửi đơn, xác nhận, giỏ hàng và lịch nhắc.

Màn hình xác nhận đơn quan trọng nhất về an toàn: ảnh gốc bên trái phóng to được, bảng bên phải sửa được từng ô. Dòng kém tin cậy phải được bấm xác nhận riêng trước khi nút Gửi dược sĩ sáng lên. Trên điện thoại, ảnh nằm trên và bảng thành từng thẻ.

## Luồng nghiệp vụ và trạng thái

Đơn thuốc là đối tượng trung tâm; mọi đơn đặt đều phải trỏ về một đơn đã duyệt.

Chuyển trạng thái hợp lệ (V5 chặn mọi hướng khác):

| Từ | Sang | Điều kiện |
| --- | --- | --- |
| `DANG_DOC` | `CHO_XAC_NHAN` | AI đọc xong, lỗi hoặc quá thời gian |
| `CHO_XAC_NHAN` | `CHO_DUYET` | Người dùng đã xác nhận |
| `CHO_DUYET` | `DA_DUYET` | Dược sĩ đã chốt thuốc và số lượng |
| `CHO_DUYET` | `TU_CHOI`, `KHUYEN_DI_KHAM` | Bắt buộc có lý do |
| `DA_DUYET` | `TU_CHOI`, `KHUYEN_DI_KHAM` | Thu hồi đơn duyệt nhầm, bắt buộc có lý do |

AI lỗi hoặc quá thời gian thì đơn vẫn sang Chờ xác nhận với bảng trống để người dùng nhập tay. Phiếu tư vấn của dược sĩ dùng chung các trạng thái này nhưng bắt đầu từ Chờ xác nhận, vì không có ảnh để đọc.

**Trạng thái đơn đặt**

| Cách nhận | Chuỗi trạng thái |
| --- | --- |
| Nhận tại quầy | Mới → Đang chuẩn bị → Sẵn sàng → Hoàn tất |
| Giao hàng | Mới → Đang chuẩn bị → Đang giao → Hoàn tất |

Chỉ hủy được khi đơn đặt ở trạng thái Mới hoặc Đang chuẩn bị. Khi hủy, số lượng đã duyệt được trả lại để đặt lần khác.

**Khi người dùng bấm Gửi dược sĩ**

1. Kiểm tra mọi dòng kém tin cậy đã được xác nhận.
2. Ghi thời điểm xác nhận, đổi sang Chờ duyệt.
3. Tính trùng hoạt chất và đối chiếu dị ứng, gắn cảnh báo cho dược sĩ xem.
4. Dược sĩ nhận đơn; đơn bị khóa để người khác không duyệt cùng lúc.
5. Dược sĩ nhập số lượng duyệt cho từng dòng rồi quyết định.

## Cơ sở dữ liệu

Lược đồ có 29 bảng, tạo bởi ba tệp đầu trong năm tệp V1 đến V5, chạy theo thứ tự: `V1__khoi_tao_nha_thuoc.sql` (14 bảng), `V2__bo_sung_dot_1.sql` (5 bảng), `V3__chuc_nang_mo_rong.sql` (10 bảng). Cả ba đã chạy thử trên PostgreSQL 16. Bảng dưới là 14 bảng của V1.

| Bảng | Lưu gì | Cột đáng chú ý |
| --- | --- | --- |
| `nguoi_dung` | Tài khoản, dị ứng, bệnh nền | `vai_tro`, `da_xac_minh` |
| `thuoc`, `hoat_chat`, `thuoc_hoat_chat` | Danh mục thuốc | `ke_don`, `so_dang_ky`, `ham_luong` |
| `nha_thuoc`, `ton_kho` | Chi nhánh và tồn theo lô | `so_lo`, `han_dung` |
| `don_thuoc` | Đơn bác sĩ hoặc phiếu dược sĩ | `loai`, `trang_thai`, `ngay_ke`, `phien_ban_mo_hinh` |
| `dong_don_thuoc` | Từng thuốc trong đơn | `ten_ai_doc`, `tin_cay`, `da_sua`, `so_luong_duyet` |
| `dat_thuoc`, `dong_dat_thuoc` | Đơn đặt | `cach_nhan`, `thanh_toan` |
| `lich_uong`, `lieu_uong` | Lịch và từng liều | `gio_uong`, `mui_gio`, `xac_suat_quen` |
| `chia_se_bac_si` | Đồng ý chia sẻ | `rut_luc` |
| `nhat_ky_truy_cap` | Ai xem hồ sơ của ai | `hanh_dong`, `luc` |

**Bảng của V2 và V3**

| Tệp | Bảng | Lưu gì |
| --- | --- | --- |
| V2 | `refresh_token` | Phiên đăng nhập |
| V2 | `di_ung_hoat_chat` | Dị ứng theo hoạt chất để so bằng luật |
| V2 | `tu_thuoc` | Số lượng còn, hạn dùng |
| V2 | `xuat_lo` | Thuốc lấy từ lô nào |
| V2 | `thong_bao` | Email chờ gửi, chống gửi trùng |
| V3 | `token_tai_khoan` | Xác thực email, đặt lại mật khẩu |
| V3 | `chung_chi_hanh_nghe` | Chứng chỉ bác sĩ, dược sĩ |
| V3 | `tu_van`, `tin_nhan_tu_van` | Tư vấn với dược sĩ |
| V3 | `nguoi_than` | Người nhận báo khi bỏ nhiều liều |
| V3 | `phan_anh_thuoc`, `loi_dan` | Phản ánh, lời dặn và ngày tái khám |
| V3 | `the_khan_cap` | Thẻ khẩn cấp, mặc định tắt |
| V3 | `mo_hinh_ai`, `cau_hinh` | Phiên bản mô hình, ngưỡng và giờ nhắc |

**Luật được chặn ngay trong cơ sở dữ liệu, đã thử từng trường hợp**

| Thử làm | Kết quả |
| --- | --- |
| Đặt thuốc từ đơn chưa duyệt | Bị chặn (L1) |
| Đặt vượt tổng số lượng đã duyệt | Bị chặn (L1) |
| Lấy dòng thuốc của đơn khác | Bị chặn (L1) |
| Thuốc kê đơn nhưng chọn giao hàng, trả online | Bị chặn (L2) |
| Thuốc kê đơn chỉ có phiếu dược sĩ | Bị chặn (L2) |
| Đơn kê quá 5 ngày | Bị chặn (L2) |
| Tạo đơn tại quầy rồi đổi sang giao hàng | Bị chặn (L2) |
| Chuyển sang Chờ duyệt khi chưa xác nhận | Bị chặn (L4) |
| Thuốc không kê đơn đã duyệt, giao hàng | Được phép |

Backend vẫn kiểm tra trước để trả lỗi tiếng Việt dễ hiểu; cơ sở dữ liệu là lớp chặn cuối.

**V4 siết thêm luật, không thêm bảng.** Tệp `V4__siet_luat_phieu_tu_van.sql` chạy sau V3 và đã chạy thử, gồm cả trường hợp hai người thao tác cùng lúc.

| Thử làm | Kết quả |
| --- | --- |
| Đổi loại đơn từ đơn bác sĩ sang phiếu dược sĩ, hoặc ngược lại | Bị chặn, phải tạo đơn mới |
| Đổi thuốc sang kê đơn khi còn phiếu đang mở hoặc đơn đặt chưa xong liên quan | Bị chặn, xử lý các đơn đó trước |
| Đổi thuốc sang kê đơn khi chỉ còn phiếu đã duyệt | Được phép; đặt mới từ phiếu cũ bị chặn |
| Đổi thuốc hoặc số lượng duyệt trong đơn đã duyệt | Bị chặn |

**V5 khóa đơn đã duyệt, không thêm bảng.** Tệp `V5__khoa_don_da_duyet.sql` chạy sau V4 và đã chạy thử, gồm cả trường hợp thao tác cùng lúc.

| Thử làm | Kết quả |
| --- | --- |
| Thêm hoặc xóa dòng thuốc trong đơn đã duyệt | Bị chặn |
| Mở lại đơn đã duyệt để sửa rồi duyệt lại | Bị chặn |
| Đổi ngày kê của đơn đã duyệt để kéo dài hạn | Bị chặn |
| Tạo đơn mới ở ngay trạng thái Đã duyệt | Bị chặn |
| Dược sĩ thu hồi đơn duyệt nhầm, chuyển sang Từ chối hoặc Khuyên đi khám | Được phép, phải có lý do; không đặt mới được nữa |

**V11 chỉ cho tạo lịch uống sau khi duyệt, không thêm bảng.** Tệp `V11__lich_uong_sau_duyet.sql` thay hàm kiểm tra lịch uống của V2 và thêm hai cột `ket_qua_ai`, `ai_doc_luc` vào `don_thuoc` để dành cho kết quả đọc đơn.

| Thử làm | Kết quả |
| --- | --- |
| Tạo lịch uống khi đơn chờ xác nhận hoặc chờ duyệt | Bị chặn (L4) |
| Tạo lịch uống cho dòng được duyệt số lượng 0 | Bị chặn (L4) |
| Tạo lịch uống từ đơn đã bị thu hồi | Bị chặn (L4); các liều đã tạo không còn hiện và không đánh dấu được |

## AI1: Đọc đơn thuốc

AI1 nhận ảnh đơn in và trả về bảng thuốc kèm độ tin cậy từng dòng. AI1 chỉ chép lại, không thêm thuốc không có trên ảnh.

| Bước | Việc làm | Công cụ gợi ý | Khi thất bại |
| --- | --- | --- | --- |
| 1. Kiểm ảnh | Định dạng JPG, PNG; tối đa 10 MB; đo độ mờ | OpenCV, phương sai Laplacian | Yêu cầu chụp lại |
| 2. Chỉnh ảnh | Xoay theo EXIF, làm thẳng, tăng tương phản | OpenCV | Dùng ảnh gốc |
| 3. Tìm và đọc chữ | Khung chữ, nội dung, độ tin cậy | PaddleOCR tìm khung, VietOCR đọc | Chuyển nhập tay |
| 4. Gán nhãn | Tên thuốc, số lượng, cách dùng, chẩn đoán, ngày, khác | Luật, rồi LightGBM, rồi PhoBERT | Nhãn “khác” |
| 5. Ghép dòng | Nối số lượng và cách dùng với tên thuốc gần nhất phía trên | Tọa độ khung chữ | Để trống ô đó |
| 6. Tách cách dùng | Liều mỗi lần, số lần, thời điểm, số ngày | Biểu thức chính quy | Giữ nguyên văn cho người dùng điền |

**Độ tin cậy của dòng** là giá trị nhỏ nhất trong ba điểm: đọc chữ, gán nhãn, khớp tên thuốc. Lấy nhỏ nhất vì chỉ một bước sai là cả dòng sai. Dòng dưới 0,98 mang nhãn “Cần kiểm tra”; đây là ngưỡng khởi đầu, chỉnh lại trên tập validation.

**Thứ tự làm:** bản 1 dùng OCR có sẵn và luật để web chạy được. Bản 2 train bộ gán nhãn trên dữ liệu VAIPE-P rồi so với bản 1.

## AI2: Chuẩn hóa tên thuốc

AI2 biến chuỗi OCR thành một thuốc trong danh mục, hoặc trả lời “không chắc”. Mã chạy được nằm trong tệp `chuan_hoa_thuoc.py` đi kèm.

1. Bỏ dấu, chữ thường, sửa lỗi OCR hay gặp giữa chữ: 1 thành l, 0 thành o.
2. Biến tên thành vector TF-IDF theo cụm 2–4 ký tự, lấy 5 tên gần nhất.
3. Chỉ tự khớp khi đủ ba điều kiện: điểm từ 0,60; hơn tên thứ hai ít nhất 0,08; hàm lượng không mâu thuẫn.
4. Thiếu một điều kiện thì trả `KHONG_CHAC` và chuyển dược sĩ.

| Chuỗi đọc được | Kết quả chạy thử | Lý do |
| --- | --- | --- |
| Panado1 Extra | Khớp Panadol Extra | Sửa 1 thành l |
| Amoxicilin 500mg | Khớp Amoxicillin 500 mg | Phân biệt được với 250 mg |
| Amoxicilin | Không chắc | Có cả 250 mg và 500 mg |
| Augmentin 1000 mg | Không chắc | Danh mục chỉ có 625 mg |
| Vitamin C | Không chắc | Không có trong danh mục |

Phép thử này chỉ dùng danh mục 8 thuốc để kiểm tra logic, không phải số đo chất lượng. Bản 2 thêm LightGBM để xếp hạng lại 20 ứng viên.

**Trùng hoạt chất** dùng kết quả AI2 nhưng là luật: gom thuốc đang dùng theo hoạt chất, hoạt chất nào có từ hai thuốc thì cảnh báo. Ví dụ Panadol Extra và Efferalgan cùng chứa paracetamol.

## AI3: Dự đoán quên liều

AI3 trả về xác suất bỏ lỡ liều sắp tới để chọn cách nhắc. Giờ uống và liều không bao giờ bị thay đổi.

| Đặc trưng | Cách tính |
| --- | --- |
| `ty_le_bo_3`, `ty_le_bo_7`, `ty_le_bo_14` | Số liều bỏ chia số liều đến hạn trong 3, 7, 14 ngày trước |
| `bo_lien_tiep` | Số liều bỏ liền nhau tính đến liều trước |
| `ty_le_bo_cung_buoi` | Tỷ lệ bỏ ở cùng buổi sáng, trưa, chiều hoặc tối |
| `buoi`, `thu`, `cuoi_tuan` | Từ giờ dự kiến theo múi giờ người dùng |
| `so_thuoc_cung_gio`, `so_lieu_ngay` | Đếm từ lịch uống |
| `ngay_thu`, `ngay_con_lai` | Vị trí trong đợt điều trị |
| `tre_trung_binh_7` | Số phút trễ trung bình 7 ngày |

**Nhãn:** 1 nếu không bấm Đã uống trong 2 giờ sau giờ dự kiến. **Tránh rò rỉ dữ liệu:** mọi đặc trưng chỉ dùng liều có giờ dự kiến trước liều đang đoán; chia train và test theo thời gian.

| Xác suất | Cách nhắc |
| --- | --- |
| Dưới 0,3 | Một thông báo đúng giờ |
| 0,3 đến dưới 0,6 | Thêm một lần sau 15 phút |
| Từ 0,6 | Báo trước 10 phút, đúng giờ và sau 15 phút |

Người mới có dưới 14 liều đã ghi nhận thì chưa dùng mô hình, mặc định nhắc theo mức giữa. Các ngưỡng này là đề xuất, lưu trong cấu hình để chỉnh không cần sửa mã.

## API

Trình duyệt chỉ gọi backend; dịch vụ AI nằm trong mạng nội bộ. Tiền tố backend là `/api/v1`.

| Phương thức, đường dẫn | Vai trò | Việc |
| --- | --- | --- |
| `GET /medicines?q=&prescription=&page=` | Công khai | Tìm thuốc |
| `GET /medicines/{slug}` | Công khai | Chi tiết, kèm `purchaseAction` nếu đã đăng nhập |
| `POST /me/prescriptions` | Người dùng | Tải ảnh, trả 202 và mã đơn |
| `GET /me/prescriptions/{id}` | Người dùng | Trạng thái và các dòng |
| `POST /me/prescriptions/{id}/read` | Người dùng | Đọc ảnh đơn; lỗi thì trả `KHONG_DOC_DUOC` để nhập tay |
| `PUT /me/prescriptions/{id}/items` | Người dùng | Sửa kết quả đọc |
| `POST /me/prescriptions/{id}/confirm` | Người dùng | Xác nhận, chuyển Chờ duyệt |
| `POST /me/orders` | Người dùng | Đặt thuốc; vi phạm L1, L2 trả 409 |
| `POST /me/orders/{id}/cancel` | Người dùng | Hủy |
| `POST /me/prescriptions/{id}/schedule` | Người dùng | Tạo lịch uống từ dòng đã duyệt |
| `GET /me/doses?from=&to=` | Người dùng | Liều theo khoảng ngày |
| `POST /me/doses/{id}/taken` | Người dùng | Ghi đã uống |
| `GET /me/cabinet` | Người dùng | Tủ thuốc và cảnh báo trùng |
| `GET /pharmacist/prescriptions?status=CHO_DUYET` | Dược sĩ | Hàng chờ |
| `POST /pharmacist/prescriptions/{id}/decision` | Dược sĩ | Duyệt, từ chối, khuyên đi khám |
| `GET /doctor/patients` | Bác sĩ | Bệnh nhân đang đồng ý chia sẻ |
| `GET /admin/ai/metrics` | Quản trị viên | Tỷ lệ dòng phải sửa, số liệu gộp |

**API bổ sung**

| Đường dẫn | Vai trò | Việc |
| --- | --- | --- |
| `/auth/register`, `/login`, `/refresh`, `/logout`, `/verify-email`, `/forgot-password`, `/reset-password` | Công khai | Tài khoản |
| `/me/profile`, `/me/allergies` | Người dùng | Hồ sơ, dị ứng |
| `/me/consultations`, `/pharmacist/consultations` | Người dùng, Dược sĩ | Tư vấn, lập phiếu |
| `/me/shares`, `/me/relatives` | Người dùng | Mời bác sĩ, người thân; rút đồng ý |
| `/me/feedback`, `/doctor/feedback` | Người dùng, Bác sĩ | Phản ánh và trả lời |
| `/doctor/patients/{id}`, `/doctor/patients/{id}/report`, `/doctor/patients/{id}/notes` | Bác sĩ | Theo dõi, báo cáo, lời dặn |
| `/me/emergency-card`, `/public/emergency/{token}`, `/me/travel-list`, `/me/wallet` | Người dùng, công khai | Tiện ích |
| `/me/license`, `/admin/licenses` | Bác sĩ, Dược sĩ, Quản trị viên | Nộp và xác minh chứng chỉ |
| `/admin/users`, `/admin/medicines`, `/admin/inventory`, `/admin/orders`, `/admin/settings`, `/admin/ai`, `/admin/access-logs`, `/admin/stats` | Quản trị viên | Quản trị |

Đọc ảnh mất vài giây nên chạy nền: backend trả 202 ngay, frontend hỏi lại mỗi 2 giây cho tới khi trạng thái khác `DANG_DOC`. Backend tự tính `purchaseAction` để frontend không phải viết lại luật mua.

**Dịch vụ AI: `POST /ocr-prescription`**

```json
{
  "model_version": "rx-1.0.0",
  "prescribed_date": "2026-12-26",
  "items": [
    {
      "raw_name": "Panado1 Extra",
      "match": { "status": "KHOP", "medicine_id": "…", "score": 1.0 },
      "quantity": 20,
      "dose": "1 viên",
      "times_per_day": 2,
      "days": 10,
      "raw_usage": "Ngày uống 2 lần, mỗi lần 1 viên",
      "confidence": 0.91,
      "box": [118, 402, 640, 438]
    }
  ],
  "warnings": []
}
```

`box` là khung chữ trên ảnh, dùng để tô sáng đúng chỗ khi người dùng bấm vào một dòng. Dữ liệu trên là minh họa.

| Endpoint AI | Đầu vào | Thời gian chờ | Dự phòng |
| --- | --- | --- | --- |
| `POST /ocr-prescription` | Ảnh | 30 giây | Nhập tay |
| `POST /normalize-drug` | Chuỗi tên | 2 giây | Dược sĩ xác định |
| `POST /predict-missed-dose` | Vector đặc trưng | 2 giây | Mức nhắc giữa |
| `GET /health` | Không | 1 giây | Quản trị viên thấy cảnh báo |

Dịch vụ AI không đọc cơ sở dữ liệu. Backend gửi danh mục thuốc sang mỗi khi quản trị viên cập nhật, và tự tính đặc trưng cho AI3.

## Cấu trúc mã và thứ tự code

Chia mã theo nghiệp vụ, không chia theo loại tệp, để hai người làm song song ít đụng nhau.

```text
self-care-health/
├── frontend/                  Next.js
│   ├── public/images/         ảnh .webp đã nén
│   └── src/
│       ├── app/
│       │   ├── (public)/      trang chủ, thuoc, dang-nhap
│       │   ├── (user)/        tong-quan, gui-don, don-thuoc, lich-nhac
│       │   ├── duoc-si/  bac-si/  quan-tri/
│       ├── features/          prescription, medicine, order, reminder, cabinet
│       ├── components/ui/     nút, thẻ, bảng, hộp thoại
│       └── lib/               api-client, auth, format
├── backend/                   Spring Boot
│   └── com/team/health/
│       ├── identity/  catalog/  prescription/  order/
│       ├── reminder/  sharing/  notification/  admin/  shared/
└── ai/                        FastAPI
    ├── app/                   ocr, kie, normalize, adherence, main
    ├── training/              script train, đánh giá
    └── tests/
```

| Bước | Frontend | Backend và AI | Xong khi |
| --- | --- | --- | --- |
| 1 | Layout, trang chủ, đăng nhập | Lược đồ, đăng nhập, phân quyền | Bốn vai trò vào đúng khu vực |
| 2 | Tra cứu, chi tiết thuốc | Danh mục, nạp dữ liệu mẫu | Tìm được theo hoạt chất |
| 3 | Gửi đơn, xác nhận | Tải ảnh, AI giả trả dữ liệu cố định | Đơn chuyển sang Chờ duyệt |
| 4 | Màn hình dược sĩ | Duyệt, từ chối, cảnh báo trùng | Duyệt xong người dùng thấy ngay |
| 5 | Giỏ hàng, đặt thuốc | Luật L1, L2 | Chín trường hợp ở phần Cơ sở dữ liệu đều đúng |
| 6 | Lịch nhắc, tủ thuốc | Sinh liều, gửi nhắc | Liều hiện đúng giờ, bấm Đã uống được |
| 7 | Tô sáng dòng theo ảnh | AI1 bản 1, AI2 thật thay AI giả | Một ảnh đơn in chạy trọn trục chính |
| 8 | Bác sĩ, quản trị, tiện ích | AI1 bản 2, AI3, đánh giá | Có bảng so sánh mô hình |

Dùng AI giả ở bước 3 để frontend không phải chờ mô hình. Khi AI thật xong, chỉ đổi phần gọi dịch vụ trong backend.

**Bắt buộc trước khi demo**

- Ảnh đơn thuốc lưu ở kho riêng tư, chỉ xem qua đường dẫn có hạn; không đặt trong `public/`.
- Mỗi lần dược sĩ hoặc bác sĩ mở hồ sơ đều ghi vào `nhat_ky_truy_cap`.
- Người dùng A không mở được đơn của B khi đổi mã trên thanh địa chỉ.
- Tắt dịch vụ AI, web vẫn nhập tay và nhắc thuốc bình thường.
- Dữ liệu demo là giả và ghi rõ “Dữ liệu minh họa”.

## Nguồn

- [Long Châu: trang chủ](https://nhathuoclongchau.com.vn/)
- [Long Châu: danh mục thuốc](https://nhathuoclongchau.com.vn/thuoc)
- [Long Châu: một trang chi tiết thuốc](https://nhathuoclongchau.com.vn/thuoc/klenzit-15g-3330.html)
- [Long Châu: hướng dẫn nhắc uống thuốc](https://nhathuoclongchau.com.vn/bai-viet/huong-dan-su-dung-tinh-nang-nhac-uong-thuoc-tren-ung-dung-long-chau.html)
- [Long Châu: chính sách giao hàng, thuốc kê đơn không bán online](https://nhathuoclongchau.com.vn/chinh-sach/chinh-sach-giao-hang)
- [Hệ thống đơn thuốc quốc gia: mã đơn 14 ký tự và hạn 5 ngày](https://donthuocquocgia.vn/huong-dan-su-dung.pdf)
- [VAIPE-P trên Hugging Face: sáu nhãn dùng cho AI1](https://huggingface.co/datasets/Elfsong/VAIPE_P/viewer/default/train)

Long Châu không công bố mã nguồn hay màn hình nội bộ. Phần phân tích dựa trên các trang công khai xem ngày 27/12/2026.
