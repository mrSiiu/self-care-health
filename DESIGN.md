---
name: "Trạm Thuốc Xa Nhà — Minimalist Pharma"
description: "Minimalist Pharma với nền trắng, Deep Navy cho OTC, Cyan cho ETC và hệ màu trạng thái dễ đọc."
---

# Design System Trạm Thuốc Xa Nhà — Minimalist Pharma

Nhận diện nhà thuốc với nền trắng, xanh Navy và một màu Cyan dành cho luồng kê đơn. Áp dụng màu theo vai trò của thành phần. Dùng [Dual-Track Conversion Pattern](frontend/dual-track-conversion-pattern.md) để xác định khi nào hiển thị từng CTA.

## 1. Visual Theme & Atmosphere

- Dành khoảng **80% diện tích giao diện** cho nền trắng `#FFFFFF` và xám nhạt `#F8FAFC`. Dùng viền `1px #E2E8F0` để phân tách thẻ sản phẩm. Dành bóng nhẹ cho thành phần nổi như drawer hoặc popover.
- Dùng Navy cho hành động chính và Cyan cho gửi đơn ETC. Giữ khoảng trắng quanh giá, quy cách, thành phần và số đăng ký để nội dung dễ quét trên điện thoại.
- Màu luôn đi cùng nhãn hành động hoặc trạng thái rõ nghĩa. Dành đỏ cho cảnh báo nguy hiểm, cấp cứu và lỗi. Nút **Gửi đơn thuốc** dùng Cyan, tránh đỏ tươi `#FF0000`.

## 2. Color Palette & Roles

| Vai trò | Nền | Chữ | Tương phản |
| --- | --- | --- | --- |
| CTA OTC **Chọn mua / Thêm vào giỏ** | Deep Navy `#1E3A8A` | Trắng `#FFFFFF` | 10,36:1 |
| CTA ETC **Gửi đơn thuốc** | Cyan 600 `#0891B2` | Zinc 950 `#09090B` | 5,40:1 |
| Nội dung chính | Trắng `#FFFFFF` | Zinc 950 `#09090B` | 19,90:1 |
| Hướng dẫn và nhãn form | Xám nhạt `#F8FAFC` | Slate `#475569` | 7,24:1 |
| Nội dung phụ trên nền xám nhạt | Xám nhạt `#F8FAFC` | Slate `#64748B` | 4,55:1 |
| Nhãn **Thuốc kê đơn / Chờ duyệt** | Cam nhạt `#FFF7ED` | Cam đất đậm `#9A3412` | 6,88:1 |
| Cấp cứu và lỗi | Đỏ nhạt `#FEF2F2` | Đỏ đậm `#B91C1C` | 5,91:1 |

Chữ trên CTA và nội dung hướng dẫn phải đạt **WCAG AA từ 4,5:1**, kể cả khi hover hoặc focus. Cyan `#0891B2` với chữ trắng chỉ đạt **3,68:1**, nên CTA ETC dùng chữ Zinc 950. Viền thẻ `#E2E8F0` dùng để phân lớp. Ô nhập cần viền nhận biết rõ và vòng focus tương phản với nền.

```yaml
colors:
  primary: "#1E3A8A"
  on-primary: "#FFFFFF"
  primary-dark: "#172554"
  primary-deep: "#0F172A"
  primary-soft: "#EFF6FF"
  prescription: "#0891B2"
  on-prescription: "#09090B"
  prescription-hover: "#06B6D4"
  tint: "#ECFEFF"
  surface: "#FFFFFF"
  surface-soft: "#F8FAFC"
  on-surface: "#09090B"
  on-surface-body: "#475569"
  on-surface-muted: "#64748B"
  subtle: "#64748B"
  border: "#E2E8F0"
  border-strong: "#64748B"
  danger: "#B91C1C"
  danger-soft: "#FEF2F2"
  amber: "#9A3412"
  amber-accent: "#EA580C"
  amber-soft: "#FFF7ED"
  success: "#166534"
  success-soft: "#F0FDF4"
```

## 3. Typography Rules

- Dùng phông có dấu tiếng Việt rõ và giữ cùng hệ chữ trong mỗi màn hình.
- Dùng `tabular-nums` cho giá, số lượng và số liệu bảng.

### Cỡ chữ cho danh mục và trang chi tiết thuốc

Áp dụng bảng này trên thẻ sản phẩm và trang chi tiết thuốc (PDP), kể cả khi thành phần dùng chung có cỡ mặc định khác.

| Thành phần | Desktop | Mobile | Độ đậm | Line-height | Áp dụng |
| --- | --- | --- | --- | --- | --- |
| Tên thuốc (H1 trên PDP) | `24–28px` | `20–22px` | `700` | `1.3` | Hiện kèm hàm lượng rõ ràng |
| Tiêu đề mục (H2) | `20px` | `18px` | `600` | `1.4` | Phân tách công dụng, cách dùng và các mục y khoa |
| Nội dung hướng dẫn sử dụng | `16px` | `16px` | `400` | `1.6` | Giữ tối thiểu `15px` trong mọi biến thể |
| Giá bán và đơn vị | `18–20px` | `16–18px` | `700` | `1.2` | Dùng `tabular-nums` cho giá, hiện đơn vị Hộp, Vỉ hoặc quy cách tương ứng |
| CTA Chọn mua / Gửi đơn | `15–16px` | `15px` | `600` | `1.2` | Nút cao ít nhất `44px` |
| Tên sản phẩm trên thẻ | `15–16px` | `14–15px` | `500` | `1.4` | Giới hạn tối đa 2–3 dòng bằng `line-clamp` |
| Số đăng ký, quy cách và badge sản phẩm | `12–13px` | `12px` | `500` | `1.3` | Giữ nhãn dễ đọc ngay cả trên màn hình hẹp |

### Quy tắc đọc nội dung y khoa

- Giữ cỡ chữ tối thiểu `12px` trên toàn trang, gồm số đăng ký, ghi chú và nhãn phụ.
- Dùng `line-height: 1.5–1.6` cho đoạn mô tả dài. Hướng dẫn sử dụng dùng `1.6` trên desktop và mobile.
- Trên desktop, giới hạn cột hướng dẫn trong khoảng `65–75ch`. Mặc định dùng `max-width: 70ch`. Chiều rộng theo pixel phụ thuộc vào font và cỡ chữ.

YAML ghi các giá trị mặc định trong phạm vi của bảng.

```yaml
typography:
  medicine-title:
    desktop: 28px
    mobile: 22px
    fontWeight: 700
    lineHeight: 1.3
  medicine-section:
    desktop: 20px
    mobile: 18px
    fontWeight: 600
    lineHeight: 1.4
  medicine-instructions:
    desktop: 16px
    mobile: 16px
    fontWeight: 400
    lineHeight: 1.6
    maxWidth: 70ch
  medicine-price:
    desktop: 20px
    mobile: 18px
    fontWeight: 700
    lineHeight: 1.2
  medicine-cta:
    desktop: 16px
    mobile: 15px
    fontWeight: 600
    lineHeight: 1.2
    minHeight: 44px
  medicine-card-title:
    desktop: 16px
    mobile: 15px
    fontWeight: 500
    lineHeight: 1.4
  medicine-meta:
    desktop: 13px
    mobile: 12px
    fontWeight: 500
    lineHeight: 1.3
```

## 4. Component Stylings

### Thành phần dùng chung

- **Nút hành động.** Dùng biến thể `primary` màu Navy cho OTC và `prescription` màu Cyan cho ETC. Chọn nhãn theo quyền mua và trạng thái hồ sơ. Dùng kích thước chữ và vùng chạm trong bảng tương ứng.
- **Thẻ, biểu mẫu và điều hướng.** Dùng nền trắng, viền theo vai trò và nhãn trạng thái bằng chữ. Giữ tìm kiếm, chọn chi nhánh, tài khoản và giỏ ở vị trí dễ tìm khi luồng cần.
- **Trợ lý hỏi đáp.** Hiện bản xem trước tóm tắt để khách xác nhận trước khi chia sẻ với dược sĩ. Mở giao diện hỏi đáp độc lập với giỏ và checkout.

### Component cho hai nhánh mua thuốc

Các tên component dưới đây dùng để mô tả giao diện. Khi triển khai, tái sử dụng component tương đương trong frontend và dùng cùng logic chọn CTA giữa thẻ sản phẩm và PDP. Xem [Dual-Track Conversion Pattern](frontend/dual-track-conversion-pattern.md) và [hợp đồng API](docs/backend-api.md).

#### Product Card — `MedicineCard` và `ComplianceBadge`

| Khu vực | Cách hiển thị |
| --- | --- |
| Đầu thẻ | Ảnh sản phẩm nền trắng, khung `16:10`. Góc trên trái hiện nhãn **Thuốc kê đơn** cho ETC bằng chữ cam đất `#9A3412` trên nền `#FFF7ED`. Với OTC có thể hiện nhãn **Không kê đơn**. Chỉ hiện **Giảm giá** hoặc **Freeship** khi dữ liệu xác nhận ưu đãi áp dụng. |
| Thân thẻ | Tên sản phẩm dùng `line-clamp-2`. Quy cách đóng gói và hoạt chất chính nằm ngay dưới tên khi có dữ liệu danh mục. |
| Chân thẻ OTC | Hiện giá theo đơn vị cùng bộ chọn nhanh nếu có nhiều quy cách. Dòng đủ điều kiện dùng nút **Chọn mua** với biến thể `primary` màu Navy. OTC chưa được duyệt dẫn đến **Gặp dược sĩ**. |
| Chân thẻ ETC | Khi cần gửi đơn, thay vị trí giá bằng **Cần tư vấn dược sĩ** và dùng nút **Gửi đơn thuốc** với biến thể `prescription` màu Cyan, chữ Zinc 950. Với đơn đang xử lý hiển thị **Xem trạng thái đơn**. Dòng đủ điều kiện dùng **Giữ tại nhà thuốc**. |

Dữ liệu API dùng trường `prescription` để nhận diện nhánh. Quyền mua, trạng thái duyệt và số lượng khả dụng quyết định hành động thực tế.

#### Unit Selector — Bộ chọn quy cách

Dùng nhóm radio dạng pill có nhãn **Quy cách**, với các lựa chọn như **Hộp**, **Vỉ**, **Viên**. Chỉ hiển thị đơn vị bán có trong danh mục. Khi đổi quy cách, cập nhật đồng thời đơn giá, ghi chú quy đổi như **1 vỉ = 10 viên**, và giới hạn số lượng dựa trên định mức được duyệt và dữ liệu tồn khả dụng. Nếu số lượng đã chọn vượt giới hạn mới, hiện lỗi cạnh bộ chọn và yêu cầu khách xác nhận lại số lượng. Dùng cùng cách hiển thị trên PDP và giỏ.

#### Prescription Upload Drawer — Gửi đơn thuốc

Mở drawer từ cạnh phải trên desktop hoặc bottom sheet trên mobile. Giữ tên thuốc đang xem làm ngữ cảnh. Khi mở, đưa focus vào tiêu đề hoặc trường đầu tiên. Hỗ trợ Escape và trả focus về CTA sau khi đóng.

- **`DropzoneUploader`** cho kéo thả trên desktop hoặc chọn ảnh và mở camera trên điện thoại khi thiết bị hỗ trợ. Hiện ảnh xem trước, cho xoay, thay ảnh và thử lại khi lỗi tải. Hợp đồng hiện tại nhận một ảnh JPEG hoặc PNG tối đa 5 MB. Gửi nhiều trang cần API hỗ trợ.
- **`QuickContactForm`** có thể lấy tên thuốc từ ngữ cảnh và dùng thông tin liên hệ của tài khoản khi cần. Chỉ hiển thị họ tên, số điện thoại hoặc ghi chú khi luồng tiếp nhận có hợp đồng sử dụng các trường đó. Yêu cầu đăng nhập trước khi gửi. Giữ thông tin liên hệ, ảnh đơn và ghi chú ngoài URL, log và analytics.
- **`ConsultationStatusTracker`** dùng ba mốc **Đã nhận ảnh / Chờ bạn xác nhận → Đang chờ dược sĩ duyệt → Đủ điều kiện giữ tại quầy**. Theo trạng thái backend để hiện trường hợp cần bổ sung, hết hạn hoặc bị từ chối. Chỉ hiện thông tin gọi xác nhận khi có trạng thái tương ứng.

#### Clinical Spec Sheet — Nội dung y khoa trên PDP

- **`StickyAnchorNav`** hiển thị các mục có nội dung đã kiểm duyệt như **Thành phần**, **Công dụng**, **Cách dùng**, **Tác dụng phụ**, **Lưu ý** và **Bảo quản**. Dùng liên kết tới ID tiêu đề, chừa khoảng bù cho header cố định và đánh dấu mục đang xem. Cho phép cuộn ngang trên mobile. Tôn trọng tùy chọn giảm chuyển động khi cuộn tới mục.
- **`SafetyCalloutBox`** dùng nền vàng nhạt `#FEF3C7`, chữ `#78350F` và viền trái `4px` màu `#9A3412` để làm nổi bật phần **Chống chỉ định**. Lấy nội dung từ tài liệu thuốc đã được kiểm duyệt. Khung có tiêu đề bằng chữ để nhận biết mức cảnh báo.

#### Split-Cart — Giỏ tách luồng và đề xuất của dược sĩ

- **`PendingPrescriptionCard`** nằm trên danh sách mua hàng và đọc `pendingPrescriptions`. Hiện mã tham chiếu, trạng thái và **Xem đơn thuốc**. Chỉ hiện tên dược sĩ khi API trả dữ liệu được phép hiển thị. Khi có `assistedOffers`, hiện khu vực **Sẵn sàng giữ tại quầy** và CTA **Giữ tại nhà thuốc** để khách tự chọn chi nhánh và xác nhận. Cập nhật bằng tải lại API giỏ. Chỉ dùng trạng thái thời gian thực khi có kênh được tích hợp.
- **`StandardCartList`** đọc `checkoutGroups`. Hiện các dòng tự phục vụ đủ điều kiện theo từng lượt và tổng tiền tương ứng. Khách có thể tiếp tục lượt OTC đã duyệt khi ETC còn chờ. TPCN chỉ xuất hiện khi danh mục và chính sách mua của dự án hỗ trợ.

#### Trust & Floating Support — Kiểm duyệt và hỗ trợ

- **`PharmacistBadge`** đặt dưới tiêu đề bài viết hoặc thông tin thuốc. Chỉ hiện tên, chức danh và số chứng chỉ hành nghề khi metadata kiểm duyệt đã xác minh và được phép công khai.
- **`FloatingConsultFAB`** nằm góc dưới phải, mở các kênh hỗ trợ đã cấu hình như **Gọi dược sĩ** hoặc **Chat Zalo tư vấn**. Chỉ dùng nhãn **Miễn phí** khi kênh có thông tin xác nhận. Chừa khoảng cách với CTA cố định trên PDP, nút giỏ và widget AI. Nút hỗ trợ có nhãn truy cập rõ ràng và vùng chạm tối thiểu `44×44px`.

## 5. Layout Principles

- **Lưới cơ bản**: Hệ `4px` / `8px` của Tailwind v4; gap `12px` / `16px` / `24px`.
- **Độ phân cách phẳng & sạch**: Giữa các section dùng viền `1px #E2E8F0` hoặc đổi nền giữa `#ffffff`, `#F8FAFC`, `#ECFEFF`, `#0F172A` — **không** dùng SVG sóng cong hay họa tiết trang trí thừa.
- **Hỗ trợ tiếp cận & in ấn**: Skip link `Đến nội dung chính`, `aria-live="polite"`, `prefers-reduced-motion`, `@media print` (ẩn `.no-print`).

### Bảng khoảng cách desktop và mobile

| Thành phần | Padding | Margin / Gap | Mục đích |
| --- | --- | --- | --- |
| Khung trang | `0 16px` mobile, `0 24px` desktop | `margin-inline: auto`, `max-width: 1200–1280px` | Giữ lề an toàn và canh giữa nội dung |
| Section lớn | `32px 0` mobile, `48–64px 0` desktop | `gap: 24–32px` khi xếp các khối | Tách các khối như tìm kiếm, tra cứu bệnh lý, danh mục thuốc và tư vấn |
| Thẻ sản phẩm | `12px` mobile, `16px` desktop | Lưới thẻ `gap: 12px` mobile, `gap: 16–20px` desktop | Tách ảnh, nhãn, tên và CTA |
| Nút hành động | `10px 16px` nút vừa, `12px 24px` nút chính | `gap: 8–12px` giữa các nút | Cao tối thiểu `44px`, đặt đích `48px` cho nút chính |
| Ô tìm kiếm và ô nhập form | `12px 16px` | `margin-bottom: 16px` giữa các nhóm trường | Cao tối thiểu `44px`, đặt đích `48px` cho trường nhập chính |
| Khung cảnh báo y khoa | `16px` mobile, `20px` desktop | `margin: 20px 0` | Tạo khoảng thở quanh nội dung chống chỉ định |
| Khối nội dung trên PDP | `20–24px` trong mỗi card | `gap: 24px` giữa các mục | Tách thành phần, cách dùng và các nhóm thông tin y khoa |

### Khoảng cách tương tác và nhịp đọc

- **Vùng chạm.** Mỗi nút chọn quy cách, nút tăng giảm số lượng và CTA cần vùng chạm tối thiểu `44×44px`. Giữ khoảng hở tối thiểu `8px` giữa các nút kề nhau, dùng `12px` khi đủ chỗ để giảm bấm nhầm.
- **Nhịp đọc.** Với nội dung hướng dẫn `16px`, chừa `12–16px` giữa các đoạn và `8–12px` từ H2 tới nội dung đầu tiên. Khoảng cách phía trên H2 lớn hơn khoảng cách tới nội dung của chính nó.
- **Drawer gửi đơn.** Dùng padding `20px` trên mobile và `24–32px` trên desktop. Vùng tải ảnh `Dropzone` dùng padding `24px 16px`.

YAML ghi giá trị mặc định để triển khai các khoảng trên.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  container-max-width: 1280px
  container-inline-mobile: 16px
  container-inline-desktop: 24px
  section-block-mobile: 32px
  section-block-desktop: 48px
  section-gap: 24px
  product-card-padding-mobile: 12px
  product-card-padding-desktop: 16px
  product-grid-gap-mobile: 12px
  product-grid-gap-desktop: 16px
  button-padding: "10px 16px"
  primary-button-padding: "12px 24px"
  control-gap: 8px
  touch-target-min: 44px
  primary-control-height: 48px
  field-padding: "12px 16px"
  field-group-gap: 16px
  safety-box-padding-mobile: 16px
  safety-box-padding-desktop: 20px
  safety-box-margin-block: 20px
  pdp-card-padding: 24px
  pdp-section-gap: 24px
  paragraph-gap: 16px
  heading-content-gap: 8px
  prescription-drawer-padding-mobile: 20px
  prescription-drawer-padding-desktop: 24px
  prescription-dropzone-padding: "24px 16px"
  header-height: 108px
rounded:
  card: 16px
  field: 12px
  badge: 9999px
  full: 9999px
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## 6. Không gian làm việc cho dược sĩ và nhân viên nhà thuốc

### Vòng đời hồ sơ, đặt thuốc và bàn giao

| Mốc hiển thị | Căn cứ từ backend và vai trò thực hiện |
| --- | --- |
| **Chờ khách xác nhận → Chờ dược sĩ duyệt** | Ảnh tải lên tạo hồ sơ `CHO_XAC_NHAN`. Khách kiểm tra nội dung và xác nhận để chuyển sang `CHO_DUYET`. |
| **Đang đối chiếu / Đang tư vấn** | Đối chiếu dùng quyền nhận duyệt trên hồ sơ. Tư vấn dùng trạng thái phiên riêng. Giữ người đang xử lý, phiên bản và hạn nhận duyệt trong vùng nhìn thấy. |
| **Cần bổ sung / Từ chối** | Bổ sung ảnh là trạng thái đề xuất cần API riêng. Từ chối hoặc khuyên đi khám dùng quyết định hiện hành, có lý do và lịch sử. |
| **Đã duyệt / Chờ khách xác nhận giữ tại quầy** | Duyệt làm hồ sơ chuyển `DA_DUYET`. Khi đề xuất ETC sẵn sàng, khách chọn chi nhánh và xác nhận giữ. OTC đủ điều kiện tiếp tục theo luồng giỏ. |
| **Đã giữ tồn / Đang chuẩn bị** | Checkout thành công mới ghi nhận phân bổ theo FEFO. Nhân viên nhìn thấy lô đã phân bổ và đối chiếu số lượng trước khi đóng gói. |
| **Sẵn sàng tại quầy / Đang giao** | Đơn nhận tại quầy dùng `SAN_SANG`. Nhánh giao phù hợp dùng `DANG_GIAO`. Khi quét mã, xác nhận cả sản phẩm và lô nếu dữ liệu cho phép. |
| **Hoàn tất / Đã hủy / Xử lý đổi trả** | `HOAN_TAT` và `DA_HUY` thuộc vòng đời đơn đặt. Quy trình đổi trả cần theo dõi riêng và kiểm tra hàng trước khi cho nhập lại tồn bán được. |

### Thanh điều hướng và ca trực

Workspace dùng route riêng `/pharmacist/*` với cổng phân quyền dược sĩ. Khung cửa hàng, giỏ và widget tư vấn của khách thuộc các route cửa hàng. Backend tiếp tục kiểm tra quyền trên mỗi thao tác.

Khung desktop cao `100vh`, ưu tiên `100dvh` khi trình duyệt hỗ trợ. Top bar cao `56–64px`, có bộ chọn chi nhánh, ô tra tên thuốc, hoạt chất và số đăng ký (`Ctrl+K`, `Enter` mở kết quả đầy đủ, `Esc` đóng gợi ý), lối vào tổng kết ca và tài khoản. Chỉ bật quét mã vạch và hiển thị trạng thái ca khi có dữ liệu từ API tương ứng.

Hai trạng thái ca là **Sẵn sàng nhận đơn** và **Tạm nghỉ**. Khi có phân công tự động, backend chỉ giao yêu cầu mới cho dược sĩ đã xác minh, đúng phạm vi chi nhánh và đang sẵn sàng. Hiện trạng thái ca sau khi máy chủ xác nhận. Khi chưa có tích hợp phân công, dùng **Nhận đơn** trên hàng đợi.

Sidebar rộng `240px` khi mở và `64px` khi thu gọn. Đặt **Tổng quan ca trực** trước các mục **Hàng đợi đơn**, **Tư vấn trực tuyến**, **Kho & Lô hàng** và **Tra cứu thuốc**. Các lối vào **Tra khách & đơn cũ**, **Thu tiền & tổng kết ca** và **Đơn hỗ trợ khách** theo quyền và tích hợp thực tế. Icon có tooltip và nhãn truy cập. Trên màn hẹp, dùng thanh điều hướng ngang và xếp dọc nội dung khi hai cột không đủ chỗ.

Storefront dùng khoảng đệm `16–24px` và nút cao `44–48px`. Workspace dùng khoảng đệm `8–12px` với bảng gọn và điều hướng bàn phím. Hai giao diện dùng chung nhãn phân loại OTC/ETC và cách hiển thị dữ liệu thuốc như hàm lượng, dị ứng và chống chỉ định khi nguồn cung cấp.

### Trang tổng quan ca trực

Đặt **Tổng quan ca trực** ở đầu sidebar dược sĩ. Trang dùng chi nhánh đang chọn trên top bar và hiển thị phạm vi ca đang xem. Các chỉ số, hàng đợi và thao tác lấy theo quyền của người đang trực. Khi đổi chi nhánh hoặc ca, tải lại dữ liệu theo phạm vi mới. Phân biệt số đếm bằng 0, đang tải và chưa có dữ liệu.

#### Dải tác vụ ưu tiên

Bốn thẻ KPI ở hàng đầu mở thẳng danh sách với bộ lọc tương ứng. Ví dụ trong bảng chỉ minh họa định dạng.

| Thẻ | Dữ liệu và hành động |
| --- | --- |
| **Đơn thuốc ETC chờ duyệt** | Số hồ sơ chờ và thời gian đã chờ của hồ sơ lâu nhất, ví dụ `4 đơn · Lâu nhất 03:45`. Mở **Duyệt đơn** với bộ lọc chờ tiếp nhận. |
| **Đơn online chờ soạn** | Số đơn online đã xác nhận thanh toán và đang chờ soạn để giao, ví dụ `7 đơn cần soạn`. Mở **Soạn đơn & Đóng gói**. |
| **Lô cận hạn dưới 3 tháng** | Số lô còn dưới 3 tháng sử dụng, ví dụ `5 lô`. Mở danh sách lô cận hạn để đối chiếu điều kiện xuất theo FEFO hoặc lập phiếu trả hàng theo quyền. |
| **Thuốc chạm mức tồn tối thiểu** | Số mã hàng có tồn khả dụng bằng hoặc dưới ngưỡng tại chi nhánh, ví dụ `12 mã`. Mở danh sách để đối chiếu và gửi yêu cầu bổ sung từ kho tổng khi được cấp quyền. |

#### Vùng làm việc 65% / 35%

- **Cột trái 65% — Hàng đợi việc cần làm.** Hiện 5–7 việc ưu tiên gồm đơn cần duyệt, yêu cầu tư vấn gấp hoặc đơn cần đóng gói theo bộ lọc. Có hai tab **Đơn chờ duyệt** và **Đơn chờ đóng gói**. Mỗi dòng hiển thị loại việc, mã, thời gian chờ, trạng thái và nút **Nhận xử lý ngay** khi người trực có quyền. Mở hồ sơ công việc sau khi backend xác nhận nhận thành công. Nếu người khác đã nhận, cập nhật hàng đợi và báo kết quả. Cập nhật theo sự kiện khi có kênh hỗ trợ, kèm nút tải lại.
- **Cột phải 35% — GPP và ca trực.** Xếp ba khối theo thứ tự bên dưới. Trên màn hình hẹp, đặt cột này sau hàng đợi.

| Khối | Dữ liệu và hành động |
| --- | --- |
| **Nhiệt độ và độ ẩm** | Hiện theo khu vực quầy hoặc tủ lạnh và mốc ghi trong ngày, ví dụ `Sáng: 24,5 °C · 62% (Đạt)`, `Chiều: Chưa ghi nhận`. Nút **Nhập chỉ số ngay** mở biểu mẫu đúng vị trí và mốc đo. Trạng thái **Đạt** hoặc **Vượt ngưỡng** dùng ngưỡng đã cấu hình cho từng khu vực. |
| **Thông báo chuyên môn và thu hồi thuốc** | Hiện cảnh báo thu hồi lô, thông báo chuyên môn đã xác thực và tình trạng hết hàng toàn hệ thống. Ghi nguồn, thời điểm, sản phẩm, số lô và phạm vi áp dụng nếu có. Mở chi tiết để xem hướng xử lý đã được ban hành. |
| **Tóm tắt ca hiện tại** | Hiện số đơn đã duyệt và doanh số đã thu trong phạm vi ca của dược sĩ khi backend cung cấp đủ dữ liệu. Tách tiền mặt và chuyển khoản khi có số liệu. **Kết ca & Bàn giao** mở bước rà soát số liệu và việc còn tồn trước khi xác nhận. |

#### Lối tắt và điều hướng mặc định

Đặt lối tắt ở góc phải phần đầu trang hoặc ngay dưới thông tin ca trực. Hiện **Tạo đơn tại quầy (F1)**, **Tra cứu tương tác thuốc**, **Tạo phiếu nhập / chuyển kho** và **In lại tem liều dùng** theo quyền và tích hợp. Giữ nút bấm trên màn hình khi trình duyệt dùng `F1` cho chức năng trợ giúp. Tra tương tác dùng nguồn chuyên môn đã duyệt. In lại tem dùng dữ liệu hướng dẫn đã xác nhận của đơn.

- **Dược sĩ trưởng và quản lý quầy** vào **Tổng quan ca trực** mặc định để xem đơn tồn, chỉ số GPP và tồn kho.
- **Dược sĩ chuyên trách duyệt đơn online hoặc đứng quầy** có thể đặt **Duyệt đơn** hoặc **POS** làm trang mặc định trong phạm vi quyền. **Tổng quan ca trực** vẫn có trong sidebar để kiểm tra tiến độ và bàn giao.

### Panel hàng đợi yêu cầu tư vấn

Panel rộng `280–320px` nằm sau thanh điều hướng bên trái. Cho thu gọn thành nút **Mở hàng đợi** khi cần thêm chỗ đối chiếu. Tỷ lệ cột được tính trên vùng làm việc còn lại. Giữ hồ sơ đang mở khi đổi bộ lọc hoặc thu gọn panel.

| Bộ lọc | Dữ liệu hiển thị |
| --- | --- |
| **Chờ tiếp nhận** | Hồ sơ có thể nhận duyệt. Dùng nhãn **Chờ gọi** khi có tác vụ gọi được giao. |
| **Đang tư vấn** | Phiên dược sĩ đang xử lý. Hiển thị người phụ trách khi API cung cấp. |
| **Chờ khách chốt** | Đề xuất đã duyệt, khách chưa xác nhận giữ tại quầy. |
| **Cần bổ sung ảnh** | Hồ sơ có yêu cầu bổ sung được ghi nhận. Mở bộ lọc khi API hỗ trợ trạng thái này. |

Thẻ hồ sơ hiển thị mã yêu cầu, tên khách trong phạm vi được xem, giờ gửi, số ảnh và nhãn trạng thái. Số đếm lấy từ backend. Dùng cập nhật thời gian thực khi có kênh sự kiện, có nút tải lại khi cần. Hiện đồng hồ SLA theo hạn gọi lại thực tế do backend trả về. Mốc 15 phút chỉ dùng khi đã cấu hình SLA tương ứng. Thời hạn giữ quyền duyệt có nhãn riêng.

### Màn hình đối chiếu đơn thuốc

Trên desktop, dùng hai cột **38% / 62%** trong phần không gian còn lại. Cột trái hiển thị ảnh đơn gốc và ngữ cảnh, hoặc khung chat khi mở phiên tư vấn. Cột phải hiển thị cảnh báo ở đầu, tìm kiếm và bảng đối chiếu thuốc, lô và hạn dùng theo FEFO khi API có dữ liệu. Trong phiên tư vấn, cột phải dành cho phiếu thuốc không kê đơn. Ghim mã đơn, trạng thái nhận duyệt và phiên bản. Thanh quyết định nằm cuối khung đối chiếu để có thể thao tác khi danh sách dài.

| Vùng | Đặc tả component |
| --- | --- |
| **Cột trái — `CustomerContextCard`** | Ghim ở đầu cột. Hiện tên khách, tuổi, số điện thoại, dị ứng đã khai và lịch sử đơn khi hồ sơ cung cấp dữ liệu và dược sĩ có quyền xem. Dùng chi nhánh hoặc khu vực nhận dự kiến để đối chiếu tồn. Ưu tiên hiển thị khu vực thay vì địa chỉ đầy đủ khi chỉ cần chọn chi nhánh. Nút **Gọi khách** chỉ hiện khi có kênh gọi được cấu hình. VoIP trên trình duyệt cần tích hợp riêng. |
| **Cột trái — `PrescriptionImageCanvas`** | Xem ảnh gốc qua API có xác thực. Có nút phóng to, thu nhỏ, xoay 90°, chỉnh sáng/tương phản và đặt lại. Con lăn điều khiển zoom khi đang thao tác với ảnh. Mọi thao tác có nút điều khiển bằng bàn phím. Chỉnh ảnh chỉ ảnh hưởng bản xem. Điều hướng nhiều trang chỉ hiện khi hồ sơ và API hỗ trợ nhiều ảnh. |
| **Cột trái — Ghi chú của khách** | Hiện thuốc khách chọn từ trang sản phẩm và ghi chú khách gửi kèm nếu có. Giữ phần này riêng khỏi ảnh gốc và nội dung đã được dược sĩ đối chiếu. |
| **Cột phải — `OmniDrugSearchInput`** | Tìm theo tên biệt dược và hoạt chất. Thêm tra SKU khi API có dữ liệu. Hiện tồn khả dụng theo chi nhánh đang chọn. Dùng mũi tên để chọn gợi ý, Enter để xác nhận và Tab để tới ô số lượng. |
| **Cột phải — `PrescriptionLineItemsTable`** | Các cột gồm **Thuốc trên đơn / Thuốc đối chiếu**, **Đơn vị**, **Số lượng kê / duyệt**, **Lô & hạn dùng**, **Cách dùng ghi trên đơn** và **Thành tiền tham chiếu**. Lô FEFO trong màn này là bản xem trước. Backend phân bổ lô thực tế khi khách xác nhận đặt hoặc giữ thuốc. |
| **Cột phải — `ClinicalAlertBanner`** | Tóm tắt cảnh báo và liên kết tới từng dòng. Trình bày ba cấp **Cần xử lý** (đỏ), **Cần đối chiếu** (vàng cam) và **Lưu ý** (xanh dương) bằng nhãn chữ và biểu tượng. Cảnh báo trùng hoạt chất và dị ứng lấy từ backend. Chỉ khóa duyệt khi backend xác nhận điều kiện chặn. Mở cảnh báo tương tác hoặc vượt liều khi đã có dữ liệu chuyên môn được duyệt và hợp đồng API. |
| **Cột phải — Lời dặn và quyết định** | Dược sĩ kiểm tra lời dặn đã ghi, xem tổng tham chiếu và chọn **Duyệt đơn**, **Từ chối** hoặc **Khuyên đi khám**. Lời dặn gắn đúng hồ sơ hoặc dòng thuốc. Khi có API và phân quyền, khách đọc ở chi tiết hồ sơ hoặc đơn. In nhãn cần tích hợp riêng và dùng nội dung đã xác nhận. |

Nút chính **Duyệt đơn** gửi đúng phiên bản và chờ backend xác nhận trước khi cập nhật giao diện. Backend chuẩn bị đề xuất giữ thuốc sau duyệt. Khách vẫn chọn chi nhánh và xác nhận giữ ETC tại quầy. Khi từ chối hoặc khuyên đi khám, yêu cầu lý do. Khi mất quyền nhận duyệt hoặc phiên bản thay đổi, thông báo rõ và cho tải lại hồ sơ.

### Thanh chốt và xử lý ngoại lệ

Ghim `ActionFooterBar` ở đáy cột phải. Hiện tổng tham chiếu khi có dữ liệu giá, nút **Duyệt đơn** và nhóm thao tác phụ **Xử lý ngoại lệ**. Khi đề xuất giữ thuốc đã sẵn sàng, khách thấy hành động **Giữ tại nhà thuốc**. Thông báo Zalo/SMS chỉ mở khi đã tích hợp, dùng thông báo trạng thái thay cho liên kết thanh toán ETC.

| Ngoại lệ | Hành động và phản hồi |
| --- | --- |
| Ảnh mờ, cắt mất góc hoặc hồ sơ thiếu thông tin cần xác minh | **Yêu cầu chụp lại đơn** khi API hỗ trợ. Dược sĩ chọn hoặc nhập lý do, khách thấy cần bổ sung gì. Hồ sơ chờ bổ sung tạm dừng duyệt. Ảnh mới đi qua bước đối chiếu lại. |
| Hết đúng biệt dược trên đơn | **Chuyển sang tư vấn**. Dược sĩ đối chiếu hồ sơ và thực hiện quy trình được phê duyệt nếu cân nhắc thuốc tương đương. Mọi thay đổi cần được ghi nhận và xác nhận theo nghiệp vụ. Giữ nguyên dòng đơn gốc để truy vết. |
| Đơn hết hạn, hồ sơ không hợp lệ hoặc mặt hàng ngoài phạm vi phục vụ của kênh | **Từ chối** hoặc **Khuyên đi khám** theo trường hợp. Lưu lý do, trả trạng thái cho khách và giữ lịch sử xử lý. |
| Mất quyền duyệt, thay đổi phiên bản hoặc gửi yêu cầu lỗi | Hiện lý do và lối tải lại hồ sơ. Chỉ xác nhận duyệt thành công khi backend trả kết quả. |

### Điều hướng nghiệp vụ

Thanh bên thu gọn **`56–64px`** trên desktop. Mỗi mục có biểu tượng, nhãn truy cập và trạng thái đang chọn. Chỉ hiện màn hình theo quyền của nhân viên.

| Màn hình | Thành phần và trạng thái |
| --- | --- |
| **Hàng đợi duyệt đơn** | Màn hình mặc định. Hiện **Chờ tiếp nhận** và **Đang xử lý** theo trạng thái hồ sơ và quyền nhận duyệt. Phiên gọi tư vấn có trạng thái riêng khi kênh gọi được tích hợp. Đề xuất đã duyệt hiển thị **Chờ khách xác nhận giữ tại quầy**. Nhóm hồ sơ cần xử lý lại ghi rõ lý do từ chối hoặc lỗi. Số đếm và dữ liệu lấy từ backend. Chỉ hiện đếm ngược SLA khi backend có hạn phản hồi được cấu hình. Thời hạn giữ quyền duyệt 15 phút là thông tin khác với SLA gọi lại. |
| **Soạn đơn và đóng gói** | Dùng cho đơn đã chốt hoặc lượt giữ tại quầy sẵn sàng soạn. Liệt kê số lượng và số lô đã phân bổ, hạn dùng và vị trí kệ nếu có dữ liệu. Khi tích hợp máy quét, xác nhận đúng sản phẩm **và lô** trước khi báo lấy hàng thành công. Nếu mã hộp chỉ nhận diện sản phẩm, yêu cầu đối chiếu số lô riêng. |
| **Kho và lô thuốc** | Lọc theo chi nhánh, hạn dùng và tồn khả dụng. Cho cấu hình ngưỡng **Sắp hết hạn** (ví dụ, dưới 6 tháng) và **Tồn dưới mức tối thiểu**. Chỉ hiển thị trạng thái đồng bộ Cơ sở dữ liệu Dược Quốc Gia khi tích hợp đó đã được cấu hình và backend trả kết quả. |
| **Lịch sử và hồ sơ dược** | Tra theo mã hồ sơ, khoảng ngày, chi nhánh và trạng thái. Hiện người thực hiện, thời điểm, phiên bản và quyết định theo quyền. Tách lịch sử truy cập hồ sơ khỏi quyết định duyệt. Khi có tích hợp dữ liệu dược quốc gia, hiện kết quả đồng bộ do backend trả về. |

### Web POS, kho và sổ sách GPP

- **Web POS** là màn hình đề xuất ưu tiên bàn phím. Vùng trên khoảng **70%** hiển thị các dòng từ quét mã hoặc tra cứu, có thuốc, hàm lượng, lô, hạn, đơn vị, số lượng, giá và thành tiền. Vùng dưới khoảng **30%** dành cho ghi chú đã xác nhận, tổng và phương thức thanh toán. Tiền mặt, QR, điểm tích lũy, hóa đơn và in nhãn chỉ bật khi đã tích hợp. Gợi ý phím tắt chỉ hiện với lệnh đã hỗ trợ và có nút thao tác tương ứng.
- **Kho và lô thuốc** có bộ lọc tồn thấp, sắp hết hạn, ETC và hàng kiểm soát theo quyền. Dùng hàng nhóm theo sản phẩm và mở rộng từng lô để xem hạn, tồn thực tế, tồn giữ, tồn khả dụng và vị trí kệ khi có dữ liệu. Thay đổi lô đã phân bổ phải qua luồng được backend hỗ trợ.
- **Sổ sách và nhật ký GPP** là phần đề xuất. Nhật ký nhiệt độ, độ ẩm lưu thời điểm, vị trí, người ghi, số đo và kết quả theo cấu hình bảo quản đã duyệt của từng khu vực. Hiển thị nhãn vượt ngưỡng do backend trả và giữ lịch sử xử lý. Đồng bộ dữ liệu dược quốc gia có trạng thái riêng khi tích hợp.

### Công việc trong ca tại nhà thuốc

Các màn hình dưới đây là đặc tả đề xuất cho dược sĩ và nhân viên được cấp quyền. Chỉ bật thao tác ghi dữ liệu sau khi backend có quyền theo chi nhánh và hợp đồng nghiệp vụ tương ứng.

| Màn hình | Luồng thao tác | Trạng thái và kiểm soát |
| --- | --- | --- |
| **Tổng kết ca bán hàng** | Chọn chi nhánh và ca hoặc khoảng thời gian → xem **Tổng đã thu**, **Tiền mặt**, **Tiền chuyển khoản** và danh sách giao dịch tương ứng → đối chiếu và chốt ca khi có quyền. | Tổng lấy từ giao dịch đã xác nhận. Tách doanh số, tiền hoàn, chuyển khoản chờ xác nhận và chênh lệch đối soát. Hiển thị khoảng giờ của ca và thời điểm cập nhật. |
| **Tra khách và đơn cũ** | Nhập số điện thoại chính xác → chọn hồ sơ khớp → xem những đơn nhân viên được phép truy cập → mở chi tiết phục vụ tư vấn. | Che bớt số điện thoại trên danh sách, giới hạn dữ liệu theo vai trò và ghi nhật ký truy cập. Gửi dữ liệu tra cứu qua kênh API riêng tư. Giữ số điện thoại ngoài URL, log và analytics. |
| **Chuyển hàng nội bộ** | Chọn chi nhánh gửi và nhận → chọn thuốc, lô, hạn dùng và lượng cần chuyển → tạo phiếu → xác nhận xuất và xác nhận nhận ở hai đầu. | Hiện **Nháp → Chờ xuất → Đang chuyển → Đã nhận**. Hàng đang chuyển chưa tính vào tồn khả dụng ở chi nhánh nhận. Nếu thiếu, hỏng hoặc sai lô, ghi chênh lệch trước khi hoàn tất đối soát. |
| **Bán tại quầy và hóa đơn điện tử** | Lên đơn từ POS → đối chiếu thuốc, số lượng và giá → xác nhận phương thức thanh toán → phát hành hóa đơn → xem hoặc in bản hóa đơn đã phát hành. | Tách trạng thái đơn, thanh toán và hóa đơn. Khi phát hành chậm hoặc lỗi, hiển thị trạng thái để nhân viên tải lại hoặc thử lại theo hợp đồng nhà cung cấp. Gửi lại yêu cầu phát hành cần tránh tạo trùng hóa đơn. |
| **Lên đơn online hỗ trợ khách** | Từ phiên tư vấn hoặc hồ sơ khách, chọn thuốc đủ điều kiện → tạo bản nháp hoặc đề xuất → khách xem lại quy cách, giá, địa điểm và xác nhận. | Giữ kiểm tra quyền mua, tồn và giá ở backend. OTC vẫn cần dòng đã duyệt. ETC đi qua duyệt và đề xuất giữ tại quầy. Bản nháp chưa ghi nhận đã thanh toán hoặc giữ tồn. |

### Màu, chữ và mật độ

| Token | Giá trị | Áp dụng |
| --- | --- | --- |
| `staff-canvas` | `#F1F5F9` | Nền màn hình làm việc |
| `staff-surface` | `#FFFFFF` | Khung ảnh, bảng và thẻ hồ sơ |
| `staff-table-border` | `#CBD5E1` | Đường kẻ hàng và cột |
| `staff-approve` | `#15803D`, chữ trắng | CTA **Duyệt đơn** |
| `staff-table-text` | `13–14px` | Dùng `tabular-nums` cho số lượng, tồn, giá và đồng hồ |
| `staff-spacing-unit` | `4px` | Lưới khoảng cách và căn thẳng cột |
| `staff-cell-padding` | `6px 10px` | Ô bảng compact |
| `staff-row-height` | `36–40px` | Hàng compact khi dùng chuột hoặc bàn phím |

Trạng thái hàng chờ và ngưỡng SLA dùng chữ hoặc số đếm cùng màu.

### Pharmacist UI Kit

| Component | Đặc tả |
| --- | --- |
| `PrescriptionImageCanvas` | Thanh công cụ nổi ở cạnh dưới có zoom `50–300%`, pan, xoay `90°`, chỉnh sáng/tương phản, đặt lại và chuyển trang khi có nhiều ảnh. Con lăn chỉ phóng to trong vùng ảnh đang thao tác. Giữ các nút có nhãn và thao tác được bằng bàn phím. |
| `OmniDrugSearchInput` | Gợi ý dạng bảng nhỏ gồm **Tên thuốc · Hoạt chất · Tồn khả dụng · Giá bán**. Dùng **↑ / ↓** để di chuyển, **Enter** để chọn và **Tab** để tới số lượng. Khi dữ liệu kho hoặc giá chưa về, hiện trạng thái tải hoặc chưa có dữ liệu tại cột tương ứng. |
| `DrugLineItemCard` | Tên thuốc `15–16px/600`; hoạt chất và hàm lượng `13px`, màu `#475569`. Giữ tên, hàm lượng và dạng bào chế cạnh nhau để đối chiếu các tên gần giống. ETC dùng nhãn cam đất theo màu nhận diện, OTC dùng nhãn rõ chữ. |
| `DosageBuilder` | Biểu mẫu đề xuất để lưu nội dung đã được người có chuyên môn xác nhận. Có trường theo buổi, lượng, đơn vị và thời điểm dùng, cùng ô giữ nguyên văn khi cách dùng không biểu diễn được bằng trường cấu trúc. Các ô bắt đầu rỗng và cần xác nhận trước khi lưu hoặc in. |
| `AuditLogTimeline` | Hiện thời điểm, người thực hiện, hành động và phiên bản. Hiện giá trị trước/sau khi có dữ liệu và quyền xem. Tách thay đổi nghiệp vụ khỏi nhật ký truy cập hồ sơ. |
| `FefoBatchSelector` | Ô chọn lô tham chiếu trên từng dòng khi API trả dữ liệu. Hiện số lô, hạn dùng và lượng khả dụng theo đơn vị hiển thị. Mặc định trỏ tới lô còn hạn với ngày hết hạn sớm nhất đủ điều kiện xuất. Nếu cần lấy nhiều lô, hiện các lô liên quan. Dùng nhãn vàng **Sắp hết hạn** theo ngưỡng kho, ví dụ dưới 6 tháng. Dùng nhãn đỏ **Hết hạn** và loại lô đó khỏi lựa chọn. Backend xác nhận lô thực tế khi giữ tồn. |
| `ClinicalAlertBanner` | Hiện tóm tắt cảnh báo hoạt chất trùng hoặc dị ứng ngay trên bảng, kèm chỉ dẫn tới dòng liên quan. Cảnh báo vượt liều tham chiếu hoặc tương tác nghiêm trọng chỉ hiển thị khi có nguồn dữ liệu chuyên môn đã duyệt và quy tắc backend tương ứng. |
| `SlaTimerBadge` | Dùng hạn phản hồi từ backend khi có SLA. Hiển thị thời gian còn lại bằng chữ và số. Xanh khi **trên 10 phút**, vàng khi **5–10 phút**, đỏ tĩnh khi **dưới 5 phút**. Khi hết hạn, hiện **Quá hạn**. Thời gian khóa quyền nhận duyệt dùng nhãn riêng. |
| `ActionFooterBar` | Ghim cuối cột đối chiếu. Hiện tổng tham chiếu nếu có dữ liệu giá, nút **Duyệt đơn** và **Từ chối**. Có thể thêm **Yêu cầu chụp lại đơn** khi API hỗ trợ. Phím tắt `Ctrl+Enter` dùng cùng đường xử lý với nút duyệt, chỉ hoạt động khi dữ liệu hợp lệ, đang giữ quyền duyệt và chưa có yêu cầu gửi dở. Enter trong ô tìm kiếm vẫn dùng để chọn gợi ý. |

### Khoảng cách compact cho Staff Portal

| Thành phần | Padding | Margin / Gap | Kích thước và ghi chú |
| --- | --- | --- | --- |
| Workspace | `12px` hoặc `16px` | `gap: 12px` giữa hai cột | Lấp đầy chiều rộng khả dụng sau sidebar, dùng `min-width: 0` cho cột có bảng để tránh tràn ngang toàn trang |
| Sidebar | `8px` | `gap: 4px` giữa các mục | Rộng `56–64px` khi thu gọn. Icon có tooltip và tên truy cập |
| Thẻ hàng đợi | `10px 12px` | `margin-bottom: 8px` | Bố cục gọn để thấy khoảng 7–10 đơn trên màn hình desktop phù hợp |
| Ô bảng thuốc | `6px 10px` | Viền đáy `1px solid #CBD5E1` | Hàng cao `36–40px` ở chế độ compact, cho tăng khi có lỗi hoặc nội dung dài |
| Ô nhập số lượng và chọn đơn vị | `4px 8px` | `gap: 4px` | Cao `28–32px` khi dùng chuột hoặc bàn phím |
| Toolbar ảnh đơn | `6px 12px` | `gap: 8px` | Cách đáy khung ảnh `12px`. Nền mờ nhẹ, chữ và icon giữ độ tương phản rõ |
| Nút chốt đơn | `8px 16px` | `gap: 8px` | Cao `36–40px` ở chế độ compact. Hiện phím tắt cạnh nút nếu có |
| Khung cảnh báo | `8px 12px` | `margin-bottom: 12px` | Tóm tắt trong 1–2 dòng khi phù hợp. Cho xem đầy đủ khi nội dung dài |

- **Khung phẳng.** Phân ranh giới các vùng bằng viền `1px solid #CBD5E1`. Dùng nền khác nhẹ và đường kẻ cố định để phân biệt toolbar, bảng và footer.
- **Đầu và chân bảng cố định.** Ghim ô tìm thuốc và đầu bảng ở đầu vùng làm việc, ghim `ActionFooterBar` ở cuối. Chỉ vùng danh sách ở giữa cuộn dọc. Chừa khoảng đệm cuộn để dòng đang focus và lỗi nhập luôn nằm ngoài vùng bị che.
- **Thiết bị cảm ứng.** Chuyển ô nhập, nút tăng giảm và CTA sang vùng chạm tối thiểu `44×44px`, nới chiều cao hàng khi cần.

[Xem hợp đồng backend cho nhận duyệt, xem ảnh, đối chiếu hoạt chất và đề xuất giữ thuốc](docs/backend-api.md)

## 7. Đặc tả màn hình theo vai trò

Các màn hình dưới đây mô tả luồng vận hành của Trạm Thuốc Xa Nhà. Dùng [hợp đồng API](docs/backend-api.md) để xác định dữ liệu có thể hiển thị và thao tác có thể bật. Các màn hình đề xuất cần quyền và API tương ứng trước khi đưa vào vận hành.

### Khách hàng

Dùng Minimalist Pharma, CTA Navy cho mua OTC và CTA Cyan cho gửi đơn ETC. Trên mobile, cho phép ghim một hành động chính ở đáy PDP hoặc checkout khi đủ điều kiện. Chừa chỗ cho nội dung và nút hỗ trợ nổi.

| Màn hình | Thứ tự nội dung và hành động chính | Trạng thái và xử lý |
| --- | --- | --- |
| **Trang chủ và tra cứu thuốc** (`/`, `/medicines`) | Ô tìm tên thuốc hoặc hoạt chất → bộ lọc danh mục → lưới thẻ OTC/ETC. Mỗi thẻ dùng CTA theo quyền mua hiện tại. | Có trạng thái đang tải, rỗng và thử lại. Giữ bộ lọc và vị trí cuộn khi khách quay lại từ PDP. Với truy vấn triệu chứng, dẫn tới nội dung đã duyệt hoặc tư vấn. |
| **Chi tiết thuốc** (`/medicines/[slug]`) | Ảnh, tên và hàm lượng → nhãn phân loại → quy cách, giá khi áp dụng và CTA → mục thông tin y khoa. Bộ chọn quy cách cập nhật giá và giới hạn lượng khi có dữ liệu. | OTC chưa duyệt dẫn đến **Gặp dược sĩ**. ETC chưa có đơn hợp lệ dẫn đến **Gửi đơn thuốc**. ETC có đề xuất hợp lệ dẫn đến **Giữ tại nhà thuốc**. Phân biệt hết tồn và hết định mức khi API trả nguyên nhân. |
| **Gửi và xác nhận đơn** (`/submit-prescription`, drawer từ PDP) | Đăng nhập → tải ảnh và xem trước → kiểm tra hoặc nhập dòng thuốc → **Xác nhận gửi dược sĩ**. | Lỗi tải cho thay ảnh hoặc thử lại. Sau tải ảnh, hiển thị **Chờ bạn xác nhận**. Chỉ hiển thị **Chờ dược sĩ duyệt** sau phản hồi xác nhận từ backend. |
| **Đơn thuốc của tôi** (`/prescriptions`) | Danh sách theo trạng thái → chi tiết đúng hồ sơ → dòng được duyệt và lượng còn lại. CTA tiếp theo tùy trạng thái là **Xác nhận đơn**, **Xem kết quả** hoặc **Giữ tại nhà thuốc**. | Hiện riêng trạng thái chờ xác nhận, chờ duyệt, đã duyệt, từ chối hoặc khuyên đi khám. Khi đơn hết hạn hoặc bị thu hồi, tải lại kết quả và bỏ CTA đặt. Khi đã duyệt nhưng chưa có đề xuất, cho tải lại và tránh báo đã giữ tồn. |
| **Giỏ hai nhánh** (`/cart`) | Yêu cầu ETC đang xử lý → đề xuất ETC sẵn sàng giữ → nhóm checkout OTC, mỗi nhóm có tổng riêng. Cho sửa quy cách và lượng ở nhóm OTC. | Yêu cầu đang chờ nằm ngoài tổng tiền và khách vẫn xác nhận được nhóm OTC đủ điều kiện. Khi dữ liệu đổi, giữ lựa chọn còn hợp lệ, đánh dấu dòng cần xem lại. |
| **Xác nhận đặt hoặc giữ thuốc** (trong luồng giỏ) | Tóm tắt nhóm → chọn chi nhánh và cách nhận → địa chỉ nếu giao OTC → đối chiếu tổng → **Xác nhận đặt** hoặc **Xác nhận giữ tại quầy**. | ETC dùng cách nhận và thanh toán tại quầy. Chỉ mở phương thức thanh toán đã tích hợp. Khi xung đột giá, tồn hoặc quyền mua, yêu cầu khách xem lại rồi xác nhận. Gửi lại cùng nội dung dùng cùng khóa idempotency. |
| **Đơn hàng của tôi** (`/orders`) | Danh sách → chi tiết, chi nhánh/địa chỉ và hành trình giao nhận → hành động hủy khi được phép. | Tách **Đang chuẩn bị**, **Sẵn sàng tại quầy** hoặc **Đang giao**. Chỉ hiện mã vận đơn khi có dữ liệu đối tác. Đơn ETC hiển thị hướng dẫn mang đơn gốc để đối chiếu tại quầy. |
| **Tư vấn và chuyển dược sĩ** (`/consultations`, widget hỏi đáp) | Hỏi đáp → xem trước tóm tắt → khách đồng ý chuyển tiếp → xem trao đổi với dược sĩ. | Khi AI lỗi, vẫn có lối yêu cầu nhân viên. Giữ lịch sử tư vấn ngoài giỏ và checkout. |
| **Lịch nhắc thuốc** (`/reminders`) | Chọn dòng đã xác nhận → tự nhập hoặc kiểm tra thông tin liều và giờ → lưu lịch → đánh dấu đã uống. | Chỉ mở nhắc qua thông báo khi đã tích hợp. Nếu có OCR, hiện bản nháp và yêu cầu khách xác nhận trước khi lập lịch. |
| **Hỗ trợ sau mua** (đề xuất) | Từ chi tiết đơn, gửi yêu cầu hỗ trợ → theo dõi phản hồi. | Đổi trả và hoàn tiền có trạng thái riêng. Hiện kết quả khi backend hoặc đối tác xác nhận. |

### Dược sĩ

Dùng Staff Portal nền Slate và kiểu chữ compact. Áp dụng [bố cục đối chiếu hai cột](#màn-hình-đối-chiếu-đơn-thuốc) khi mở hồ sơ. Mã đơn, phiên bản và quyền nhận duyệt luôn gần CTA quyết định.

| Màn hình | Thứ tự nội dung và hành động chính | Trạng thái và xử lý |
| --- | --- | --- |
| **[Tổng quan ca trực](#trang-tổng-quan-ca-trực)** | Thẻ KPI → hàng đợi ưu tiên → chỉ số GPP, thông báo và tóm tắt ca → kết ca và bàn giao. | Áp dụng phạm vi chi nhánh, ca và quyền hiện hành. Chỉ bật hành động có API tương ứng. |
| **Hàng đợi duyệt** (`/pharmacist`) | Bộ lọc trạng thái → danh sách mã hồ sơ, giờ gửi và quyền nhận → **Nhận đơn**. | Chỉ nhận hồ sơ đủ điều kiện. Khi người khác đã nhận hoặc đơn đã xử lý, cập nhật hàng đợi và báo kết quả. Thời hạn nhận duyệt và SLA phản hồi hiển thị riêng khi có dữ liệu tương ứng. |
| **Đối chiếu và quyết định** (trong workspace dược sĩ) | Ảnh gốc và ngữ cảnh bên trái → bảng đối chiếu và tìm thuốc bên phải → cảnh báo hoạt chất/dị ứng → **Duyệt đơn**, **Từ chối** hoặc **Khuyên đi khám**. | Chỉ người có quyền trên hồ sơ được mở ảnh và ra quyết định. Hiện lỗi theo dòng và yêu cầu lý do khi từ chối hoặc khuyên đi khám. Nếu phiên bản thay đổi hoặc quyền giữ hết hạn, giữ ngữ cảnh xem và tải lại hồ sơ trước khi gửi quyết định khác. |
| **Tư vấn và lập phiếu OTC** | Mở hàng chờ tư vấn → nhận phiên → xem tóm tắt được chia sẻ → trao đổi → lập phiếu OTC nếu phù hợp hoặc đóng phiên. | Phiếu mới quay về bước khách xác nhận và đi qua duyệt. Tách trạng thái phiên tư vấn khỏi trạng thái đơn thuốc. |
| **Hỗ trợ bán hàng và tra đơn cũ** (đề xuất) | Tra khách theo quyền, đối chiếu đơn trước đó, lập bản nháp hỗ trợ hoặc mở Web POS. Tổng kết ca, chuyển kho và hóa đơn nằm trong menu nghiệp vụ dành cho người được cấp quyền. | Xem [công việc trong ca tại nhà thuốc](#công-việc-trong-ca-tại-nhà-thuốc). Tách quyền tư vấn khỏi quyền xác nhận thu tiền, chuyển kho và phát hành hóa đơn. |
| **Kết quả duyệt và thu hồi** (đề xuất màn hình lịch sử) | Tìm hồ sơ đã xử lý → xem quyết định và phiên bản → **Thu hồi** nếu có quyền và có lý do. | Hiện đã duyệt, đề xuất đang đồng bộ hoặc đã thu hồi theo dữ liệu hợp lệ. Thu hồi chặn đặt mới ngay. Đơn đã đặt đi qua quy trình xử lý riêng theo trạng thái thực tế. |

### Bác sĩ

#### Khung làm việc

- **Route và phân quyền.** Workspace riêng tại `/doctor/*`, dùng cùng bảng màu và component nền của Staff Portal. Giao diện chỉ mở cho tài khoản bác sĩ. Backend kiểm tra tài khoản đã xác minh và quyền chia sẻ còn hiệu lực trước mỗi lần đọc báo cáo.
- **Sidebar `240px`, thu gọn còn `64px`.** Đặt **Trang chính** ở đầu sidebar, tiếp theo là **Hàng đợi khám**, **Hồ sơ bệnh nhân**, **Kê đơn điện tử**, **Tái khám & Theo dõi** và **Lời mời chia sẻ**. Giữ lối vào **Bệnh nhân & Báo cáo** cho luồng chia sẻ hiện có. Hiện từng mục khi vai trò và API tương ứng đã sẵn sàng. Mỗi mục có biểu tượng, nhãn truy cập và trạng thái đang chọn. Trên màn hình hẹp, dùng thanh điều hướng ngang.
- **Top bar `56–64px`.** Hiển thị tài khoản, nút tải lại danh sách và ô tìm nhanh bằng `Ctrl+K` (hoặc `⌘+K`). Chỉ tìm theo tên hoặc mã trong danh sách bệnh nhân đang cấp quyền chia sẻ. `Esc` đóng gợi ý.
- **Khung desktop `100vh`.** Giữ sidebar và top bar trong tầm nhìn, cuộn trong vùng nội dung. Dùng khoảng đệm `8–12px` và chữ số `tabular-nums` cho số liệu tuân thủ.

#### Trang chính của bác sĩ

Đây là màn hình mặc định của workspace `/doctor` khi đã tích hợp dữ liệu lịch khám và phân quyền. Hiển thị phòng khám, ngày và ca đang xem. Chỉ lấy lịch hẹn, kết quả và hồ sơ trong phạm vi bác sĩ được phép truy cập. Phân biệt đang tải, không có ca khớp và chưa có dữ liệu tích hợp.

##### Dải chỉ số và tác vụ khẩn

Bốn thẻ ở hàng trên cùng mở hàng đợi với bộ lọc tương ứng. Số liệu bên dưới minh họa cách trình bày.

| Thẻ | Dữ liệu và thao tác |
| --- | --- |
| **Bệnh nhân đang chờ khám** | Đếm bệnh nhân tại phòng khám và phòng chờ ảo, kèm thời gian chờ lâu nhất, ví dụ `6 bệnh nhân · Chờ lâu nhất 12 phút`. Mở bộ lọc **Đang chờ khám**. |
| **Lịch hẹn Telehealth sắp tới** | Hiện ca gọi video trong 15–30 phút tới và CTA **Vào phòng khám ảo** khi phiên cho phép kết nối. Bấm vào thẻ để lọc **Khám từ xa**. |
| **Kết quả cận lâm sàng mới** | Đếm kết quả xét nghiệm hoặc siêu âm đã trả và đang chờ bác sĩ đọc, ví dụ `3 kết quả mới`. Mở bộ lọc **Có kết quả XN**. |
| **Sinh hiệu hoặc kết quả bất thường** | Thẻ đỏ kèm nhãn chữ **Cần ưu tiên**, đếm các ca có cảnh báo từ dữ liệu sinh hiệu hoặc cận lâm sàng. Mở danh sách cần bác sĩ đánh giá ưu tiên. Mức cảnh báo lấy từ cấu hình chuyên môn đã duyệt và dữ liệu do backend xác nhận. |

##### Khu vực làm việc 68% / 32%

**Cột trái 68% — Hàng đợi khám bệnh và lịch hẹn**

Thanh tab gồm **Tất cả (14)** · **Đang chờ khám (6)** · **Có kết quả XN (3)** · **Khám từ xa (3)** · **Đã hoàn thành (5)**. Số trên từng tab lấy từ phạm vi ca đang xem. Một ca có thể thuộc nhiều bộ lọc.

| Cột bảng | Nội dung |
| --- | --- |
| **STT hoặc giờ hẹn** | Số thứ tự với lượt khám trực tiếp, giờ hẹn với lượt đặt lịch, ví dụ `09:30`. |
| **Bệnh nhân** | Họ tên, tuổi, giới tính và nhãn **Khám mới**, **Tái khám**, **Mạn tính** hoặc **Ưu tiên** theo hồ sơ. |
| **Lý do khám và sinh hiệu** | Tóm tắt do điều dưỡng hoặc nhân viên tiếp đón ghi nhận. Ví dụ định dạng `Đau thượng vị 3 ngày · HA 130/85 mmHg`. |
| **Trạng thái và thao tác** | **Bắt đầu khám** mở đúng lượt khám. **Đọc kết quả & Kê đơn** mở lượt đang chờ bác sĩ đọc kết quả. Giữ bộ lọc khi quay lại trang chính. |

Hai CTA mở màn hình **Khám bệnh & Kê đơn** ba cột trên desktop rộng, gồm **ngữ cảnh bệnh nhân và tiền sử**, **phiên khám và kết quả** và **kê đơn điện tử**. Sau khi đọc kết quả, bác sĩ quyết định có kê đơn hay không. Trên màn hình hẹp, xếp các vùng theo thứ tự trên.

**Cột phải 32% — Hỗ trợ lâm sàng và tiến độ ca trực**

| Khối | Nội dung và lối tắt |
| --- | --- |
| **Ca tư vấn video kế tiếp** | Hiện bệnh nhân, giờ hẹn và tóm tắt triệu chứng đã gửi trước nếu bác sĩ có quyền xem. Có **Kiểm tra mic/camera** và **Kết nối ngay** khi phiên sẵn sàng. |
| **Bệnh nhân mạn tính cần theo dõi** | Hiện các ca sắp đến lịch tái khám, sắp hết thuốc theo kế hoạch của đơn cũ hoặc có chỉ số tự đo tại nhà được đánh dấu cần xem xét. Bấm vào dòng để mở hồ sơ theo dõi và xác nhận bước tiếp theo. |
| **Tiến độ ca và lối tắt chuyên môn** | Hiện số ca hoàn tất trên tổng ca và thời lượng khám trung bình, ví dụ `12/18 ca · 8,5 phút/ca`. Lối tắt gồm **+ Tạo đơn thuốc mẫu**, **Tra cứu mã ICD-10** và **Tra cứu tương tác thuốc**. Mẫu đơn dùng làm bản nháp để bác sĩ xem lại. |

Trên màn hình hẹp, đặt ba khối bên phải sau hàng đợi. Chỉ bật các tác vụ gọi video, đọc kết quả, theo dõi và kê đơn khi có hợp đồng API tương ứng.

#### Luồng khám và kê đơn

**Tiếp nhận khám → Đối chiếu hồ sơ sức khỏe → Kê đơn điện tử → Hẹn tái khám và theo dõi.**

Dùng bố cục **38% / 62%** cho các màn hình danh sách và chi tiết. Phiên **Khám bệnh & Kê đơn** dùng bố cục ba cột như mô tả ở trang chính. Cột trái giữ danh sách hoặc tóm tắt hồ sơ đang mở. Cột phải dành cho phiên khám, chi tiết hồ sơ hoặc biểu mẫu kê đơn. Trên màn hình hẹp, mở nội dung đã chọn thành màn hình riêng và giữ bộ lọc khi quay lại. Tên bệnh nhân và ngữ cảnh lượt khám luôn hiển thị khi soạn hoặc xác nhận đơn.

| Màn hình | Bố cục và thao tác chính | Trạng thái và điều kiện mở |
| --- | --- | --- |
| **Hàng đợi khám và tư vấn trực tuyến** | Cột trái lọc lượt khám tại phòng khám hoặc trực tuyến, sắp theo giờ hẹn. Cột phải hiện lý do khám, thông tin lượt hẹn và nút **Tiếp nhận** hoặc **Mở phiên tư vấn**. | Hiện trạng thái chờ, đang khám, đã kết thúc hoặc đã hủy từ hệ thống lịch khám. Chỉ mở kênh tư vấn khi phiên và quyền đã được xác nhận. |
| **Hồ sơ sức khỏe và tiền sử dị ứng** | Cột trái ghim tóm tắt dị ứng, bệnh nền và thuốc đang dùng. Cột phải chia các mục **Tiền sử**, **Đơn thuốc cũ** và **Kết quả xét nghiệm**, kèm nguồn và ngày ghi nhận. | Đọc theo quyền của bác sĩ đối với hồ sơ bệnh nhân. Phân biệt dữ liệu chưa có với dữ liệu đã xác nhận. Xóa chi tiết khỏi màn hình khi quyền truy cập hết hiệu lực. |
| **Kê đơn điện tử** | Cột trái giữ ngữ cảnh lượt khám, dị ứng và thuốc đang dùng. Cột phải có danh mục thuốc chuẩn, dòng thuốc với hàm lượng, dạng dùng, số lượng và hướng dẫn, cùng cảnh báo dị ứng, trùng hoạt chất hoặc tương tác khi có dữ liệu. Thanh chốt đơn có **Lưu nháp**, **Xem lại** và **Xác nhận đơn**. | Phác đồ tham khảo lấy từ nội dung đã được duyệt chuyên môn. Bác sĩ quyết định và xác nhận từng dòng thuốc. Backend kiểm tra quyền, dữ liệu bắt buộc và điều kiện chặn trước khi phát hành. |
| **Hẹn tái khám và theo dõi sau điều trị** | Cột trái là danh sách hẹn sắp tới và trạng thái theo dõi. Cột phải có lịch hẹn, nội dung cần theo dõi và báo cáo tuân thủ khi bệnh nhân đã chia sẻ. Bác sĩ có thể **Tạo lịch**, **Đổi lịch** hoặc **Hoàn tất theo dõi** khi được cấp quyền. | Hiện ngày giờ, kênh tái khám và trạng thái theo phản hồi của backend. Giữ dữ liệu đã nhập và hiển thị lý do nếu thao tác chưa lưu được. |

Đơn điện tử đã phát hành hiển thị mã và trạng thái cho bệnh nhân theo quyền. Nếu có tích hợp chuyển nội bộ, dược sĩ nhận hồ sơ trong hàng đợi thẩm định. Duyệt đơn, chọn lô FEFO và cấp phát tiếp tục ở workspace dược sĩ. Các cảnh báo dùng chung nhãn mức độ với Staff Portal và chỉ hiện khi có nguồn dữ liệu tương ứng.

#### Màn hình bệnh nhân và báo cáo

Dùng Split-View **38% / 62%** trong vùng còn lại sau sidebar. Cột trái hiển thị danh sách bệnh nhân, bộ lọc và người đang chọn. Cột phải hiển thị báo cáo 30 ngày. Cho phép thu gọn danh sách để mở rộng báo cáo. Trên màn hình hẹp, mở báo cáo thành một màn hình riêng và giữ bộ lọc khi quay lại.

| Vùng | Nội dung và hành động | Trạng thái và quyền |
| --- | --- | --- |
| **Cột trái — Bệnh nhân đã chia sẻ** | Tìm theo tên hoặc mã. Chọn **Xem báo cáo** trên một kết quả và làm nổi bật người đang xem. | Dùng `GET /doctor/patients`. Có trạng thái đang tải, danh sách trống, không khớp bộ lọc và lỗi có nút thử lại. |
| **Cột phải — Báo cáo theo dõi 30 ngày** | Tên bệnh nhân và kỳ báo cáo → số liều **Đã uống**, **Bỏ lỡ**, **Đang chờ** → biểu đồ phân bố hoặc chú giải → thời điểm cập nhật nếu có dữ liệu. | Dùng `GET /doctor/patients/{patientId}/report`. Khi mở bệnh nhân khác, bỏ báo cáo cũ khỏi vùng hiển thị trong lúc tải. Nếu quyền bị thu hồi, xóa báo cáo khỏi màn hình và quay lại danh sách. Backend ghi nhật ký truy cập. |

#### Màn hình lời mời chia sẻ

Hiện biểu mẫu **Chấp nhận lời mời chia sẻ** và danh sách bệnh nhân đang cấp quyền. Bác sĩ nhập mã người gửi, xác nhận chấp nhận rồi mở báo cáo từ danh sách. Nếu lời mời hết hiệu lực hoặc thiếu quyền, hiện lý do và đường quay lại. Chỉ hiển thị danh sách lời mời đang chờ khi có API tương ứng.

#### Phản ánh dùng thuốc và ghi chú chuyên môn

Ở chế độ demo, gắn nhãn **Dữ liệu minh họa** cho phản ánh và phản hồi. Nếu tích hợp nghiệp vụ này, dùng cột trái cho ngữ cảnh bệnh nhân và cảnh báo đã ghi nhận, cột phải cho nội dung phản ánh và phản hồi. Gắn ghi chú với đúng bệnh nhân và người thực hiện. Chỉ mở các thao tác gửi phản hồi, xem ảnh đơn hoặc kê đơn khi có quyền và API tương ứng.

### Nhân viên kho và quầy

Dùng bố cục Staff Portal rộng, bảng compact và thanh thao tác giữ vị trí khi cuộn. Bộ lọc chi nhánh là ngữ cảnh bắt buộc của danh sách soạn và tồn lô. Các API cập nhật kho và tiến độ hiện nằm dưới quyền `ADMIN`. Trước khi mở giao diện cho nhân viên kho, cần phân quyền backend theo chi nhánh và nghiệp vụ.

| Màn hình | Thứ tự nội dung và hành động chính | Trạng thái và xử lý |
| --- | --- | --- |
| **Hàng đợi soạn hàng** (đề xuất) | Bộ lọc chi nhánh và cách nhận → danh sách đơn đã xác nhận → **Bắt đầu soạn**. Hiện mã đơn, lượt nhận tại quầy/giao hàng và số dòng cần lấy. | Chỉ đưa đơn đặt hoặc giữ đã xác nhận vào hàng đợi kho. Đổi trạng thái từ **Mới** sang **Đang chuẩn bị** qua backend. |
| **Soạn và đóng gói** (đề xuất) | Danh sách dòng phân bổ theo lô → vị trí kệ nếu có → đối chiếu mã sản phẩm, số lô và số lượng → **Hoàn tất soạn**. | Hiện sai lô, thiếu lượng hoặc lô hết hạn ngay tại dòng. Yêu cầu xử lý sai lệch trước khi hoàn tất. Khi có máy quét, đối chiếu cả sản phẩm và lô. Phân bổ FEFO do backend xác định. |
| **Bàn giao tại quầy hoặc giao vận** (đề xuất) | Đơn nhận quầy → khu **Sẵn sàng** → đối chiếu mã và bàn giao. Đơn giao → xác nhận giao cho đơn vị vận chuyển → theo dõi kết quả. | Dùng nhánh `SAN_SANG` hoặc `DANG_GIAO` theo cách nhận. ETC bàn giao tại quầy sau đối chiếu. Chỉ đánh dấu hoàn tất khi nhận được xác nhận tương ứng. |
| **Tồn kho theo lô** | Tra thuốc, chi nhánh, số lô hoặc hạn dùng → xem tồn khả dụng → thêm lô hoặc điều chỉnh theo quyền. | Phân biệt hết hạn, sắp hết hạn và tồn thấp bằng chữ. Khi số lượng đã đổi, tải lại trước khi nhập điều chỉnh. Theo dõi tồn giữ và tồn khả dụng khi API cung cấp cả hai. |
| **Nhập, chuyển kho và xử lý sai lệch** (đề xuất) | Chọn nguồn và đích → nhập lô, hạn và lượng → đối chiếu trước khi xác nhận → xem lịch sử. | Theo dõi chờ nhập, đã nhận, thiếu/hỏng hoặc cần kiểm đếm. Cần API chuyển kho và nhật ký riêng trước khi bật. |

### Điểm bàn giao cần nghiệm thu

| Từ → Đến | Tín hiệu hiển thị |
| --- | --- |
| Khách → Dược sĩ | Khách xác nhận đơn và backend đổi hồ sơ sang `CHO_DUYET`. Cùng hồ sơ xuất hiện trong hàng chờ theo quyền. |
| Dược sĩ → Khách | Duyệt thành công, khách đọc được quyết định. CTA giữ ETC chỉ mở khi đề xuất hợp lệ đã có. |
| Khách → Nhân viên kho | Checkout thành công và backend đã phân bổ tồn. Khách thấy mã đơn, điểm bán thấy nhiệm vụ soạn khi màn hình kho được tích hợp. |
| Kho → Khách | Cập nhật **Sẵn sàng tại quầy** hoặc **Đang giao** từ backend. Khi hủy hợp lệ, khách thấy trạng thái hủy và lượng đã giữ được hoàn đúng lô. |
| Khách → Bác sĩ | Bệnh nhân mời bác sĩ đã xác minh. Sau khi bác sĩ chấp nhận, báo cáo xuất hiện trong danh sách được chia sẻ và lượt đọc được ghi nhật ký. Khi khách thu hồi, bác sĩ mất quyền xem. |

## 8. Quy tắc nghiệp vụ và an toàn AI

- **L1 — Không đơn đã duyệt thì không đặt được thuốc**: Mọi nút mua đi qua `purchaseAction` từ backend/store.
- **L2 — Thuốc kê đơn chỉ nhận tại quầy**: Cần đơn bác sĩ còn hạn `≤ 5 ngày`, không giao hàng/trả online; phiếu dược sĩ không mở khóa thuốc kê đơn.
- **L3 — AI chỉ thu thập thông tin, tóm tắt & chuyển tiếp**: Tuyệt đối không chẩn đoán, không đưa xác suất bệnh, không gợi ý thuốc/liều, không tự thêm thuốc vào giỏ hàng.
- **Độc lập luồng**: Chatbot hỏi đáp và checkout/giỏ hàng tách biệt hoàn toàn. Không đưa transcript, ảnh đơn hay định danh cá nhân vào URL, log hoặc analytics.
- **Dữ liệu minh họa**: Luôn gắn nhãn `"Dữ liệu minh họa"` ở chế độ demo.
