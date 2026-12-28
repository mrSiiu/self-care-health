# Thiết kế CSDL nhà thuốc trực tuyến

Mô hình logic đề xuất cho Trạm Thuốc Xa Nhà, xây dựng từ các hành trình mua hàng và tư vấn công khai của nhà thuốc tại Việt Nam. Các bảng dưới đây là thiết kế dành cho dự án. Nguồn tham khảo mô tả trải nghiệm người mua và chính sách của từng nhà thuốc.

## 1. Quan sát và quyết định thiết kế

| Nguồn công khai | Hành vi quan sát được | Quyết định cho CSDL |
| --- | --- | --- |
| FPT Long Châu | OTC có thể đặt trực tuyến. Thuốc kê đơn được xử lý tại nhà thuốc với đơn hợp lệ. Có lựa chọn giao tận nơi hoặc nhận tại cửa hàng. | Tách yêu cầu gửi đơn, giữ thuốc tại quầy và đơn bán trực tuyến. Lưu chi nhánh và cách nhận theo từng lượt. [Chính sách giao hàng](https://nhathuoclongchau.com.vn/chinh-sach/chinh-sach-giao-hang) |
| FPT Long Châu | Khách có thể gửi thông tin và ảnh đơn để được dược sĩ liên hệ. | Lưu hồ sơ đơn, tệp riêng tư, lượt phân công và quyết định duyệt. [Giới thiệu kênh mua thuốc và gửi đơn](https://nhathuoclongchau.com.vn/bai-viet/nha-thuoc-fpt-long-chau-ra-mat-ung-dung-website-moi-va-ung-dung-mua-thuoc-truc-tuyen-49157.html) |
| Pharmacity | OTC bán trực tuyến theo quy cách nguyên bao bì mà nhà thuốc công bố. Đơn đang giao có thông tin theo dõi vận chuyển. | Tách đơn vị tồn khỏi quy cách được bán theo kênh. Tách vận đơn và lịch sử giao khỏi trạng thái đơn bán. [Chính sách giao hàng](https://www.pharmacity.vn/page/chinh-sach-giao-hang) |
| An Khang | Màn hình chọn mua có thể cho chọn nhiều đơn vị. Thuốc kê đơn dẫn đến tư vấn dược sĩ. | Dòng giỏ tham chiếu quy cách cụ thể. Phân loại sản phẩm và chính sách kênh quyết định luồng tự mua hoặc tư vấn. [Hướng dẫn mua hàng](https://www.nhathuocankhang.com/huong-dan-mua-hang-online-an-khang) |

### Phạm vi nghiệp vụ đề xuất

- **Tự phục vụ** gồm hàng chăm sóc sức khỏe, TPCN và OTC đủ điều kiện theo chính sách của cửa hàng. Tách `product_type` khỏi chính sách mua theo kênh. Khi áp dụng cho Trạm Thuốc Xa Nhà, giữ yêu cầu dòng OTC đã duyệt theo nghiệp vụ dự án. Nếu dự án mở OTC trực tiếp ở một kênh, đó là quyết định nghiệp vụ riêng.
- **Có dược sĩ xử lý** gồm ETC. Khách gửi hồ sơ và nhận đề xuất sau duyệt. Đề xuất có thể chuyển thành lượt giữ thuốc tại quầy khi khách xác nhận. Giao dịch bán hoàn tất tại quầy sau đối chiếu.
- **Giỏ hiển thị chung, thanh toán theo lượt.** Hiển thị các yêu cầu đang chờ hoặc đề xuất ETC cạnh giỏ tự phục vụ. Tổng tiền của mỗi lượt chỉ tính các dòng thuộc lượt đó.

## 2. Sơ đồ quan hệ

Sơ đồ tập trung vào đường đi từ danh mục đến xuất lô. Các bảng chi tiết và khóa ràng buộc ở phần tiếp theo.

```mermaid
erDiagram
    CUSTOMER ||--o{ CART : owns
    CART ||--o{ CART_ITEM : contains
    PRODUCT ||--o{ SELL_UNIT : sold_as
    PRODUCT ||--o{ PRODUCT_INGREDIENT : contains
    INGREDIENT ||--o{ PRODUCT_INGREDIENT : maps
    SELL_UNIT ||--o{ CART_ITEM : selected_as
    SELL_UNIT ||--o{ CHANNEL_LISTING : enabled_by
    STORE ||--o{ CHANNEL_LISTING : offers
    CHANNEL_LISTING ||--o{ PRICE : priced_by
    CUSTOMER ||--o{ RX_CASE : submits
    RX_CASE ||--o{ RX_REVISION : versioned_as
    RX_REVISION ||--o{ RX_ATTACHMENT : includes
    RX_REVISION ||--o{ RX_LINE : includes
    RX_REVISION ||--o{ RX_REVIEW : reviewed_in
    RX_REVIEW ||--o{ RX_APPROVED_LINE : authorizes
    RX_LINE ||--o{ RX_APPROVED_LINE : confirms
    RX_REVIEW ||--o| ASSISTED_OFFER : yields
    ASSISTED_OFFER ||--o{ PICKUP_HOLD : accepted_as
    CUSTOMER ||--o{ SALES_ORDER : places
    STORE ||--o{ SALES_ORDER : fulfills
    SALES_ORDER ||--|{ SALES_ORDER_LINE : contains
    SALES_ORDER ||--o{ PAYMENT_ATTEMPT : paid_by
    SALES_ORDER ||--o{ SHIPMENT : shipped_by
    STORE ||--o{ STOCK_LOT : stores
    PRODUCT ||--o{ STOCK_LOT : tracked_as
    INVENTORY_RESERVATION ||--|{ LOT_ALLOCATION : contains
    STOCK_LOT ||--o{ LOT_ALLOCATION : allocates
    SALES_ORDER_LINE o|--o{ INVENTORY_RESERVATION : reserves
    PICKUP_HOLD o|--o{ INVENTORY_RESERVATION : reserves
```

## 3. Từ điển dữ liệu

Dùng PostgreSQL. Khóa nghiệp vụ có thể dùng UUID, dữ liệu thời điểm dùng `timestamptz`, hạn dùng theo ngày dùng `date`. Tiền VND lưu số nguyên. Số lượng tồn và định mức duyệt lưu theo đơn vị cơ sở của từng sản phẩm.

| Ngữ cảnh | Bảng và trường chính | Khóa và bất biến |
| --- | --- | --- |
| Tài khoản và chi nhánh | `customer(id)`, `customer_address(id, customer_id, ...)`, `staff(id, role, verified_at)`, `staff_store(staff_id, store_id)`, `store(id, code, timezone, active)` | Mã chi nhánh duy nhất. Phân công dược sĩ theo chi nhánh và quyền đã xác minh. |
| Danh mục | `product(id, type, name, base_unit, registration_no)`, `ingredient(id, name)`, `product_ingredient(product_id, ingredient_id, strength)` | Quan hệ nhiều–nhiều cho hoạt chất. Phân loại `OTC`, `ETC`, `SUPPLEMENT`, `PERSONAL_CARE` điều khiển chính sách kênh. |
| Quy cách và giá | `sell_unit(id, product_id, sku, label, base_factor)`, `channel_listing(id, store_id, sell_unit_id, channel, purchase_mode)`, `price(id, listing_id, amount_vnd, valid_from, valid_until)` | SKU duy nhất, hệ số dương, giá không âm. Mỗi chi nhánh/kênh/quy cách có một listing. Khoảng hiệu lực giá của một listing không chồng nhau. Chế độ mua là `DIRECT`, `APPROVAL_REQUIRED`, `ASSISTED_PICKUP` hoặc `DISABLED`. |
| Tư vấn và gửi đơn | `rx_case(id, customer_id, status, current_revision_id, preferred_store_id)`, `rx_revision(id, case_id, version, prescribed_on, submitted_at)`, `rx_attachment(id, revision_id, object_key, media_type, size_bytes)`, `rx_line(id, revision_id, source_text)`, `consultation(id, case_id, assigned_staff_id, channel, status)` | Duy nhất `(case_id, version)`. Tệp gắn với đúng phiên bản đã gửi, nội dung ảnh nằm trong kho đối tượng riêng tư. Lượt tư vấn có trạng thái riêng. |
| Duyệt và đề xuất | `rx_review(id, revision_id, pharmacist_id, decision, reason, decided_at, valid_until, revoked_at)`, `rx_approved_line(id, review_id, rx_line_id, product_id, approved_qty_base)`, `assisted_offer(id, review_id, state, expires_at)`, `pickup_hold(id, offer_id, store_id, state, expires_at)` | Dòng duyệt thuộc cùng phiên bản với quyết định. Định mức dương. Quyết định duyệt gắn dược sĩ. Tối đa một đề xuất trên một quyết định duyệt, một lượt giữ đang hoạt động trên một đề xuất và một lần xuất tại quầy trên mỗi lượt giữ. |
| Giỏ và đơn bán | `cart(id, customer_id, version, state)`, `cart_item(id, cart_id, sell_unit_id, approved_line_id, qty_sell)`, `sales_order(id, customer_id, store_id, channel, fulfillment_mode, state, total_vnd)`, `sales_order_line(id, order_id, sell_unit_id, approved_line_id, qty_sell, factor_snapshot, qty_base, unit_price_vnd)` | Dòng đơn chụp lại tên, quy cách, hệ số, giá và giảm giá nếu có. Dòng cần duyệt phải tham chiếu dòng duyệt hợp lệ. Nếu giữ ETC dẫn đến bán tại quầy, dòng POS liên kết lượt giữ để tiêu thụ lượng đã giữ một lần. |
| Giao nhận và thanh toán | `order_destination(order_id, recipient_snapshot, address_snapshot)`, `shipment(id, order_id, carrier, tracking_code, state)`, `shipment_event(id, shipment_id, external_event_id, state, occurred_at)`, `payment_attempt(id, order_id, method, amount_vnd, provider_reference, state)` | Địa chỉ đơn giao được chụp tại lúc đặt. Mỗi trạng thái vận chuyển gắn vận đơn. Mã sự kiện và mã thanh toán của đối tác có khóa duy nhất theo nhà cung cấp. |
| Kho theo lô | `stock_lot(id, store_id, product_id, batch_no, expires_on, state, on_hand_base, reserved_base)`, `inventory_reservation(id, order_line_id, pickup_hold_id, approved_line_id, expires_at, state)`, `lot_allocation(reservation_id, lot_id, qty_base)`, `stock_movement(id, lot_id, operation_key, kind, qty_base, occurred_at)` | Mỗi reservation có đúng một nguồn là dòng đơn hoặc lượt giữ. Duy nhất `(store_id, product_id, batch_no)` và `(reservation_id, lot_id)`. Luôn có `0 ≤ reserved_base ≤ on_hand_base`. Điều chỉnh kho có nhật ký và khóa chống lặp. |
| Đồng bộ và nhật ký | `checkout_request(customer_id, idempotency_key, request_hash, result_order_id)`, `outbox_event(id, aggregate_id, aggregate_version, event_type, created_at, published_at)`, `consumer_receipt(consumer, event_id)`, `access_audit(id, actor_id, resource_type, resource_id, action, occurred_at)` | Duy nhất khóa idempotency theo khách, cặp consumer/sự kiện và bộ đối tượng/phiên bản/loại sự kiện. Nhật ký đọc hồ sơ lưu hành động và tham chiếu cần thiết. |

## 4. Giao dịch, vòng đời và chỉ mục

1. **Checkout tự phục vụ.** Kiểm tra chính sách của từng listing, quyền trên dòng duyệt nếu có, giá và quy cách. Khóa dòng được duyệt trước khi tính lượng đã dùng và lượng giữ còn hiệu lực. Chọn lô khả dụng theo `expires_on, id` trong cùng chi nhánh, tăng lượng giữ và ghi đơn, dòng đơn cùng các phân bổ trong một giao dịch. Gửi lại cùng khóa và nội dung trả kết quả cũ. Cùng khóa với nội dung khác trả xung đột.
2. **Xét duyệt ETC.** Phiên bản đã gửi được giữ để đối chiếu. Dược sĩ ghi duyệt hoặc từ chối cùng lý do và định mức. Ghi sự kiện trong cùng giao dịch. Worker tạo đề xuất theo khóa duy nhất của lượt duyệt. Khi xác nhận giữ tại quầy, kiểm tra lại chủ hồ sơ, quyết định hiện hành, hạn và định mức. Thu hồi hạn chế ngay các lượt mới và giải phóng phần đã giữ nhưng chưa xuất.
3. **Xuất và hoàn kho.** FEFO chọn lô còn hạn và ở trạng thái được bán. Khi giữ, tăng `reserved_base`. Khi xuất, giảm cả `on_hand_base` và `reserved_base`. Khi hủy hoặc hết hạn giữ, chỉ giảm `reserved_base`. Khi hàng đã xuất được trả lại, ghi nghiệp vụ hoàn riêng và kiểm tra tình trạng trước khi cho bán lại.
4. **Tách vòng đời.** Hồ sơ đi qua nháp, chờ duyệt, duyệt/từ chối hoặc thu hồi. Lượt giữ đi qua giữ chỗ, nhận tại quầy, hết hạn hoặc hủy. Đơn bán và thanh toán có trạng thái riêng. Webhook vận chuyển hoặc thanh toán chống xử lý trùng theo mã đối tác.
5. **Chỉ mục.** Ưu tiên tìm kiếm tên thuốc, hoạt chất và số đăng ký. Dùng chỉ mục ghép `stock_lot(store_id, product_id, expires_on, id)` cho FEFO, hàng chờ theo trạng thái và giờ gửi, lịch sử đơn theo khách và giờ tạo, outbox theo sự kiện chưa phát và reservation theo thời điểm hết hạn. Kiểm tra truy vấn với dữ liệu mẫu đủ lớn trước khi chọn chỉ mục tìm kiếm riêng.
6. **Dữ liệu nhạy cảm.** Đặt ảnh trong bucket riêng, cấp quyền xem ngắn hạn sau kiểm tra quyền và ghi nhật ký. Giữ ảnh, nội dung tư vấn và dữ liệu liên hệ ngoài URL, log, analytics và sự kiện đồng bộ. Hàng chờ dược sĩ và kho vận chỉ nhận dữ liệu cần cho vai trò tương ứng.

### Ví dụ kiểm tra thiết kế

Hai vỉ OTC, mỗi vỉ 10 viên, tạo lượng giữ 20 viên. Nếu lô hết hạn sớm nhất có 7 viên khả dụng và lô tiếp theo có 16 viên, hệ thống giữ 7 và 13, còn dư 3 viên ở lô thứ hai. Nếu giỏ đồng thời có một yêu cầu ETC đang chờ duyệt, lượt OTC vẫn có thể xác nhận nếu đủ điều kiện. Yêu cầu ETC chỉ tạo lượt giữ riêng sau khi duyệt và khách xác nhận chọn chi nhánh.
