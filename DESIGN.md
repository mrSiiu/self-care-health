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

### Kiểu chữ dùng chung

- **Font stack**: `"Be Vietnam Pro", "Inter", "Open Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif` — nạp cục bộ qua `@fontsource/be-vietnam-pro` (`400/500/600/700`) tối ưu dấu tiếng Việt và hoạt động ổn định trong Docker.
- **Icon system**: **Flaticon UIcons — Solid Rounded** (`@flaticon/flaticon-uicons/css/solid/rounded.css`, class `fi fi-sr-*`, dùng qua adapter [icons.tsx](frontend/src/components/ui/icons.tsx) và class `.ui-icon` đồng bộ với Tailwind `size-3` đến `size-8`). Ghi nguồn `Uicons by Flaticon` tại footer.
- **Canh số đều (`tabular-nums`)**: Bắt buộc cho giá tiền (`đ`), số lượng trong giỏ, số bước quy trình, khoảng cách `km` và giờ nhắc thuốc.
- **Cân bằng dòng (`text-wrap: balance`)**: Áp dụng cho `h1`, `h2`, `h3`.

| Cấp độ | Font Weight | Desktop Size / Line Height | Mobile Size / Line Height | Sử dụng |
| --- | --- | --- | --- | --- |
| Hero Display (`h1`) | `700` | `48px` (`3rem`) / `1.15` | `36px` (`2.25rem`) / `1.2` | Tiêu đề hero trang chủ |
| Page Title (`h1`) | `700` | `32px–36px` / `1.22` | `28px` / `1.25` | `PageHeader`, `Banner` |
| Section Heading (`h2`) | `700` | `30px–36px` / `1.25` | `24px` / `1.3` | Tiêu đề khối trang chủ |
| Card / Drawer Title (`h2`/`h3`) | `600` | `18px–20px` / `1.35` | `16px–18px` / `1.35` | Tiêu đề nhóm thuốc, thẻ tiện ích và drawer AI |
| Body (`p`, base) | `400` | `16px` (`1rem`) / `24px` | `16px` (`1rem`) / `24px` | Nội dung chính, mô tả, hội thoại |
| Button / Link Label | `600` | `15px–16px` / `1.25` | `15px–16px` / `1.25` | Nút và liên kết dùng chung |
| Badge / Meta / Caption | `600` (badge), `400` (meta) | `13px–14px` / `20px` | `13px–14px` / `20px` | Nhãn và phụ chú dùng chung |
| Cart Count Micro | `700` | `12px` / `1` | `12px` / `1` | Huy hiệu số lượng giỏ hàng |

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
  display-lg:
    fontFamily: "Inter"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 55px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 35px
  headline-md:
    fontFamily: "Inter"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 38px
  title-lg:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 27px
  title-md:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
  body-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  label-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 20px
  label-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
  body-sm:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  label-xs:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 12px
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

### Core Primitives
- **Buttons (`.btn`)**: Cao tối thiểu `44px` (`min-h-11`), bo góc pill `rounded-full`, padding `10px 16px` cho nút vừa và `12px 24px` cho nút chính, `font-semibold`, `whitespace-nowrap`, disabled `opacity-50`.
  - `.btn-primary` cho CTA OTC. Nền `#1E3A8A`, chữ trắng, hover `#172554`.
  - Biến thể `prescription` cho CTA ETC. Nền `#0891B2`, chữ `#09090B`, hover `#06B6D4`.
  - `.btn-outline`: Nền trắng, viền `1px #1E3A8A`, chữ `#1E3A8A`, hover `#EFF6FF`.
  - `.btn-quiet`: Không viền, chữ `#1E3A8A`, hover `#EFF6FF`.
- **Inputs & Selects (`.field`)**: Cao tối thiểu `44px`, đích `48px`, padding `12px 16px`, bo góc `12px` (`--radius-field`), nền trắng, viền `1px #64748B`, chữ `#09090B`, placeholder `#64748B`, vòng focus `2px solid #1E3A8A`.
- **Cards (`Card`)**: Bo góc `16px` (`--radius-card`), nền trắng, viền `1px #E2E8F0`, padding `20px` mobile / `24px` desktop.
- **Badges (`Badge`, `RxBadge`, `RxStatusBadge`, `OrderStatusBadge`)**: Bo góc pill (`rounded-full`), chữ `12px font-semibold`, icon `14px` đi kèm chữ rõ nghĩa, gồm Navy, cam đất, đỏ cảnh báo, Cyan nhạt và xám.
- **Filter Tab Bar**: Thanh trắng bo `rounded-card` viền `#E2E8F0` `p-2`, tab đang chọn nền Navy, chữ trắng, bo pill, tab phụ `text-pe-muted hover:bg-pe-surface hover:text-pe-ink`, kèm chip đếm số lượng `tabular-nums` (dùng thống nhất trên `/orders`, `/prescriptions`, `/pharmacist`, `/doctor`, `/account/health-profile`).
- **Quick View Modal (`QuickViewModal`)**: Mở từ nút `Xem nhanh` trên `MedicineCard`, hiển thị 2 cột ảnh/giá quy đổi đơn vị/hoạt chất/lưu ý/điều kiện giao–nhận quầy, đi kèm `useFocusTrap` (dùng chung cho cả 5 dialog/drawer).
- **Personal Account Hub (`/account/*`)**: Khung 2 cột `PersonalShell` với sidebar sticky trái tông Navy đậm và 8 nhánh con (thông tin cá nhân, đơn hàng, đơn thuốc, sổ địa chỉ CRUD, lịch nhắc, tủ thuốc, tái khám, hồ sơ sức khỏe).
- **Navigation (`SiteHeader`)**: Sticky top 2 hàng nền trắng sạch (`108px` desktop):
  - Hàng 1 (`64px`, viền đáy `1px #E2E8F0`): Logo xếp chồng (`Chăm sóc xa nhà` nghiêng nhỏ phía trên `Trạm Thuốc Xa Nhà`), vạch ngăn dọc, bộ chọn chi nhánh dạng `Nhận / giao từ · Nhà thuốc Đèn Sáng >` đồng bộ với trang chủ, badge `Dữ liệu minh họa` (`amber`), cụm phải gồm `Xin chào, Đăng nhập` (hoặc menu tài khoản), `Hỏi đáp AI`, `Giỏ hàng`.
  - Hàng 2 (`44px`, căn giữa, viền đáy `1px #E2E8F0`): `Tra cứu thuốc ⌄`, `Nhóm thuốc ⌄`, `Gửi đơn thuốc ⌄`, `Tư vấn dược sĩ`, `Tủ thuốc & Lịch nhắc ⌄`, `Tiện ích xa nhà ⌄`, `Hỏi đáp AI`.

### Domain Components
- **White Overlapping-Search Heading (Hero)**: Nền trắng sạch viền đáy `1px #E2E8F0`, ảnh dược sĩ địa phương bên trái + tiêu đề lớn `#1E3A8A` (`Dược sĩ xem đơn thuốc`), phụ đề `#475569` và pill viền mảnh `THUỐC RÕ NGUỒN GỐC · DƯỢC SĨ DUYỆT ĐƠN`. Ngay bên dưới là thẻ tìm kiếm nổi 2 tầng chồng nhẹ: thanh tìm kiếm lớn có vạch nhấn `2px #1E3A8A` nửa trái đáy + gợi ý trực tiếp (`role="combobox"`), nối với thẻ trắng phía dưới `Hoặc thực hiện nhanh qua` gồm nút trợ lý viền mảnh và nút gửi đơn Cyan (`Trợ lý hỏi đáp AI` | `Gửi đơn thuốc`).
- **Service Offerings Strip (`Khám phá dịch vụ của chúng tôi`)**: Dải 9 thẻ ngang trên nền trắng (`grid-cols-3 sm:grid-cols-5 lg:grid-cols-9`), thẻ vuông bo góc `12px` gradient trắng → `#ECFEFF/70`, icon **Flaticon Solid Rounded** trong nền tròn `#EFF6FF`, dải nhãn trắng viền mảnh sát mép trên giữa (`Dược sĩ duyệt`, `AI hỗ trợ`, `Đúng giờ`, `Mã QR` — không dùng nhãn giảm giá ảo).
- **Trust Banner (`TrustBanner`)**: Dải ngang nền `#F8FAFC` viền đáy `1px #E2E8F0`, cột trái nêu tiêu đề tin cậy + logo mini **Trạm Thuốc Xa Nhà** + pill `Dữ liệu minh họa`; cột phải gồm 4 trụ cột có vạch chia dọc trên desktop (`100% rõ nguồn gốc`, `Dược sĩ duyệt đơn`, `So trùng hoạt chất`, `Giữ tại nhà thuốc`), dùng icon **Flaticon Solid Rounded** trong ô trắng viền mảnh. Không dùng số lượt tải/đánh giá giả.
- **Category Carousel (`Mua theo danh mục`)**: Dải cuộn ngang kiểu *Shop by Category* gồm các thẻ vuông nền trắng tinh (`aspect-square`, `138px` mobile / `152px` desktop, bo góc `12px`, viền mảnh `#E2E8F0`) chứa **ảnh sản phẩm studio nền `#FFFFFF` riêng biệt không nhãn hiệu** (`cat_*.webp` lưu cục bộ trong `frontend/src/assets/images/`). Dưới thẻ chỉ hiện nhãn tiếng Việt gọn gàng 1–2 dòng; thẻ đầu tiên gắn pill Navy nền nhạt `Phổ biến`; hai mép cuộn có lớp mờ trắng và nút tròn tối `<` / `>` (`bg-pe-ink/85 text-white`).
- **Prescription Upload Banner**: Nền `#ECFEFF` (`pe-tint`), viền `#E2E8F0`, bo góc `12px`, trình bày rõ 4 bước bằng nhãn trắng viền `#E2E8F0`, CTA ETC `#0891B2` với chữ `#09090B`.
- **Floating AI Intake Chatbot Drawer (`Trợ lý hỏi đáp`)**:
  - Nút mở nổi góc dưới phải (`rounded-full`, `#1E3A8A`, hover `#172554`, đổ bóng `--shadow-elevated`).
  - Drawer trượt bên phải (`420px`, bo góc `12px`, viền `#E2E8F0`, header `#1E3A8A` có badge `Minh họa` `amber` và dải ranh giới an toàn cố định).
  - Hội thoại thích ứng kiểu Ada với nút chọn nhanh viền `#1E3A8A`, thẻ xem trước tóm tắt nền trắng viền `#1E3A8A/35`, cảnh báo đỏ cấp cứu `115` nền `#FEF2F2` chữ `#B91C1C`. Hoàn toàn tách biệt khỏi giỏ hàng và checkout.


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

### Thanh điều hướng và ca trực

Thanh trên cùng hiển thị chi nhánh đang làm việc, tên dược sĩ và trạng thái **Sẵn sàng nhận đơn** hoặc **Tạm nghỉ**. Khi có cơ chế phân công tự động, backend chỉ giao yêu cầu mới cho dược sĩ đã xác minh, đúng phạm vi chi nhánh và đang sẵn sàng. Hiển thị trạng thái ca sau khi máy chủ xác nhận. Khi chưa có tích hợp phân công, dùng thao tác **Nhận đơn** trên hàng đợi.

Thanh điều hướng bên trái thu gọn `56–64px` và có bốn mục: **Duyệt đơn ETC**, **Soạn đơn & đóng gói**, **Tra cứu kho & lô thuốc**, **Lịch sử & hồ sơ dược**. Hiện biểu tượng kèm tooltip và nhãn truy cập. Dùng quyền backend để giới hạn mục và thao tác theo vai trò.

### Panel hàng đợi yêu cầu tư vấn

Panel rộng `280–320px` nằm sau thanh điều hướng bên trái. Cho thu gọn thành nút **Mở hàng đợi** khi cần thêm chỗ đối chiếu. Tỷ lệ 45/55 của màn hình đối chiếu được tính trên vùng làm việc còn lại. Giữ hồ sơ đang mở khi đổi bộ lọc hoặc thu gọn panel.

| Bộ lọc | Dữ liệu hiển thị |
| --- | --- |
| **Chờ tiếp nhận** | Hồ sơ có thể nhận duyệt. Dùng nhãn **Chờ gọi** khi có tác vụ gọi được giao. |
| **Đang tư vấn** | Phiên dược sĩ đang xử lý. Hiển thị người phụ trách khi API cung cấp. |
| **Chờ khách chốt** | Đề xuất đã duyệt, khách chưa xác nhận giữ tại quầy. |
| **Cần bổ sung ảnh** | Hồ sơ có yêu cầu bổ sung được ghi nhận. Mở bộ lọc khi API hỗ trợ trạng thái này. |

Thẻ hồ sơ hiển thị mã yêu cầu, tên khách trong phạm vi được xem, giờ gửi, số ảnh và nhãn trạng thái. Số đếm lấy từ backend. Dùng cập nhật thời gian thực khi có kênh sự kiện, có nút tải lại khi cần. Hiện đồng hồ SLA theo hạn gọi lại thực tế do backend trả về. Mốc 15 phút chỉ dùng khi đã cấu hình SLA tương ứng. Thời hạn giữ quyền duyệt có nhãn riêng.

### Màn hình đối chiếu đơn thuốc

Trên desktop, chia vùng làm việc thành **45% xem đơn gốc** và **55% đối chiếu dòng thuốc**. Hai cột cuộn độc lập. Khi màn hình hẹp, xếp hai vùng theo chiều dọc và giữ lối quay lại ảnh gốc. Ghim mã đơn, trạng thái nhận duyệt và phiên bản cần xử lý.

| Vùng | Đặc tả component |
| --- | --- |
| **Cột trái — `CustomerContextCard`** | Ghim ở đầu cột. Hiện tên khách, tuổi, số điện thoại, dị ứng đã khai và lịch sử đơn khi hồ sơ cung cấp dữ liệu và dược sĩ có quyền xem. Dùng chi nhánh hoặc khu vực nhận dự kiến để đối chiếu tồn. Ưu tiên hiển thị khu vực thay vì địa chỉ đầy đủ khi chỉ cần chọn chi nhánh. Nút **Gọi khách** chỉ hiện khi có kênh gọi được cấu hình. VoIP trên trình duyệt cần tích hợp riêng. |
| **Cột trái — `PrescriptionImageCanvas`** | Xem ảnh gốc qua API có xác thực. Có nút phóng to, thu nhỏ, xoay 90°, chỉnh sáng/tương phản và đặt lại. Con lăn điều khiển zoom khi đang thao tác với ảnh. Mọi thao tác có nút điều khiển bằng bàn phím. Chỉnh ảnh chỉ ảnh hưởng bản xem. Điều hướng nhiều trang chỉ hiện khi hồ sơ và API hỗ trợ nhiều ảnh. |
| **Cột trái — Ghi chú của khách** | Hiện thuốc khách chọn từ trang sản phẩm và ghi chú khách gửi kèm nếu có. Giữ phần này riêng khỏi ảnh gốc và nội dung đã được dược sĩ đối chiếu. |
| **Cột phải — `OmniDrugSearchInput`** | Tìm theo tên biệt dược và hoạt chất. Thêm tra SKU khi API có dữ liệu. Hiển thị tồn khả dụng theo chi nhánh đang chọn khi có dữ liệu kho. Dùng phím mũi tên để chọn gợi ý, Enter để xác nhận và Tab để tới ô số lượng. |
| **Cột phải — `PrescriptionLineItemsTable`** | Các cột gồm **Thuốc trên đơn / Thuốc đối chiếu**, **Đơn vị**, **Số lượng kê / duyệt**, **Lô & hạn dùng**, **Cách dùng ghi trên đơn** và **Thành tiền tham chiếu**. Cách dùng theo buổi chỉ hiện khi được ghi nhận từ hồ sơ đã đối chiếu. Thông tin lô FEFO là bản xem trước. Backend phân bổ lô thực tế khi khách xác nhận đặt hoặc giữ thuốc. |
| **Cột phải — `ClinicalAlertBanner`** | Đặt cảnh báo cạnh dòng liên quan và có bản tóm tắt phía trên bảng. Dùng dữ liệu đối chiếu hoạt chất trùng và dị ứng từ backend, kèm nhãn chữ và biểu tượng. Cảnh báo tương tác thuốc cần nguồn dữ liệu chuyên môn được duyệt và API hỗ trợ. Dược sĩ xem lại từng dòng và ra quyết định. |
| **Cột phải — Lời dặn của dược sĩ** | Vùng ghi lời dặn do dược sĩ nhập và xác nhận, gắn với hồ sơ hoặc dòng thuốc phù hợp. Khi có API và phân quyền, khách đọc lời dặn ở chi tiết hồ sơ hoặc đơn liên quan. In nhãn túi thuốc cần tích hợp riêng và dùng nội dung đã xác nhận. |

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
| `PrescriptionImageCanvas` | Thanh công cụ nổi ở cạnh dưới có **Phóng to**, **Thu nhỏ**, **Xoay 90°**, **Tăng tương phản**, **Đặt lại** và chuyển trang khi có nhiều ảnh. Có thể dùng `react-zoom-pan-pinch` khi triển khai zoom/pan. Con lăn chỉ phóng to trong vùng ảnh đang thao tác. Giữ các nút có nhãn và thao tác được bằng bàn phím. |
| `OmniDrugSearchInput` | Gợi ý dạng bảng nhỏ gồm **Tên thuốc · Hoạt chất · Tồn khả dụng · Giá bán**. Dùng **↑ / ↓** để di chuyển, **Enter** để chọn và **Tab** để tới số lượng. Khi dữ liệu kho hoặc giá chưa về, hiện trạng thái tải hoặc chưa có dữ liệu tại cột tương ứng. |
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

Các màn hình dưới đây chuyển [luồng vận hành đã tổng hợp](docs/long-chau-workflows.md) thành thiết kế cho Trạm Thuốc Xa Nhà. Dùng [hợp đồng API](docs/backend-api.md) để xác định dữ liệu có thể hiển thị và thao tác có thể bật. Các màn hình đề xuất cần quyền và API tương ứng trước khi đưa vào vận hành.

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

Dùng Staff Portal nền Slate và kiểu chữ compact. Áp dụng [bố cục đối chiếu 45/55](#6-không-gian-làm-việc-cho-dược-sĩ-và-nhân-viên-nhà-thuốc) khi mở hồ sơ. Mã đơn, phiên bản và quyền nhận duyệt luôn gần CTA quyết định.

| Màn hình | Thứ tự nội dung và hành động chính | Trạng thái và xử lý |
| --- | --- | --- |
| **Hàng đợi duyệt** (`/pharmacist`) | Bộ lọc trạng thái → danh sách mã hồ sơ, giờ gửi và quyền nhận → **Nhận đơn**. | Chỉ nhận hồ sơ đủ điều kiện. Khi người khác đã nhận hoặc đơn đã xử lý, cập nhật hàng đợi và báo kết quả. Thời hạn nhận duyệt và SLA phản hồi hiển thị riêng khi có dữ liệu tương ứng. |
| **Đối chiếu và quyết định** (trong workspace dược sĩ) | Ảnh gốc và ngữ cảnh bên trái → bảng đối chiếu và tìm thuốc bên phải → cảnh báo hoạt chất/dị ứng → **Duyệt đơn**, **Từ chối** hoặc **Khuyên đi khám**. | Chỉ người có quyền trên hồ sơ được mở ảnh và ra quyết định. Hiện lỗi theo dòng và yêu cầu lý do khi từ chối hoặc khuyên đi khám. Nếu phiên bản thay đổi hoặc quyền giữ hết hạn, giữ ngữ cảnh xem và tải lại hồ sơ trước khi gửi quyết định khác. |
| **Tư vấn và lập phiếu OTC** | Mở hàng chờ tư vấn → nhận phiên → xem tóm tắt được chia sẻ → trao đổi → lập phiếu OTC nếu phù hợp hoặc đóng phiên. | Phiếu mới quay về bước khách xác nhận và đi qua duyệt. Tách trạng thái phiên tư vấn khỏi trạng thái đơn thuốc. |
| **Kết quả duyệt và thu hồi** (đề xuất màn hình lịch sử) | Tìm hồ sơ đã xử lý → xem quyết định và phiên bản → **Thu hồi** nếu có quyền và có lý do. | Hiện đã duyệt, đề xuất đang đồng bộ hoặc đã thu hồi theo dữ liệu hợp lệ. Thu hồi chặn đặt mới ngay. Đơn đã đặt đi qua quy trình xử lý riêng theo trạng thái thực tế. |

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

## 8. Design System Notes for Stitch Generation

- **Atmosphere keywords** — Minimalist Pharma, Deep Navy for OTC, Cyan with Zinc 950 text for ETC, white and pale gray surfaces, thin Slate borders, Vietnamese typography.
- **Canonical colors** — `#1E3A8A` OTC, `#0891B2` ETC, `#FFFFFF` canvas, `#F8FAFC` alternate surface, `#E2E8F0` card border, `#09090B` primary text.
- **Reusable Prompts cho Stitch**:
  1. **Storefront Homepage (`1280×1800`)**: *"Design a clean Vietnamese online pharmacy storefront homepage for 'Trạm Thuốc Xa Nhà' using the full Minimalist Pharma design system in DESIGN.md (#1E3A8A Deep Navy, #F8FAFC surface, #ECFEFF highlight banner, #E2E8F0 borders, Inter/Open Sans, 12px/8px radii, NO curved waves, NO peach/botanical theme, NO flash sales). Include sticky 2-row white header (64px utility bar with stacked logo, branch selector, login, 'Hỏi đáp AI', cart + 44px centered category nav), clean white editorial heading with pharmacist portrait and 2-tier overlapping floating search card (navy accent hairline + 'Hoặc thực hiện nhanh qua' with 'Trợ lý hỏi đáp AI' and a Cyan 'Gửi đơn thuốc' CTA with Zinc 950 text), 8 category cards, 6 branch-stocked medicine cards with Rx/OTC badges and Deep Navy OTC buttons and Cyan ETC buttons with Zinc 950 text, #ECFEFF 4-step prescription banner, and bottom-right floating AI button."*
  2. **Medicine Search & Detail (`1280×1024`)**: *"Design the Vietnamese medicine search and detail screen for 'Trạm Thuốc Xa Nhà' using Minimalist Pharma DESIGN.md tokens. Crisp #F8FAFC background, #ffffff bordered cards, #1E3A8A OTC buttons, #0891B2 ETC buttons with #09090B text, active ingredient metadata table, registration number, branch stock availability cards, and rule-based purchase CTA button."*
  3. **Ada-Style AI Intake Chatbot Drawer & Handoff Preview (`1280×900`)**: *"Design the 'Trạm Thuốc Xa Nhà' storefront softly dimmed behind a 420px right-side AI intake drawer following Minimalist Pharma DESIGN.md (#1E3A8A header with amber 'Minh họa' badge, fixed safety disclaimer, Ada-style single-question prompt with #1E3A8A outlined choice buttons, structured summary handoff preview card with #1E3A8A consent CTA and outline cancel button, zero cart/checkout controls)."*

## 9. Domain & AI Safety Guardrails (Quick Reference)

- **L1 — Không đơn đã duyệt thì không đặt được thuốc**: Mọi nút mua đi qua `purchaseAction` từ backend/store.
- **L2 — Thuốc kê đơn chỉ nhận tại quầy**: Cần đơn bác sĩ còn hạn `≤ 5 ngày`, không giao hàng/trả online; phiếu dược sĩ không mở khóa thuốc kê đơn.
- **L3 — AI chỉ thu thập thông tin, tóm tắt & chuyển tiếp**: Tuyệt đối không chẩn đoán, không đưa xác suất bệnh, không gợi ý thuốc/liều, không tự thêm thuốc vào giỏ hàng.
- **Độc lập luồng**: Chatbot hỏi đáp và checkout/giỏ hàng tách biệt hoàn toàn. Không đưa transcript, ảnh đơn hay định danh cá nhân vào URL, log hoặc analytics.
- **Dữ liệu minh họa**: Luôn gắn nhãn `"Dữ liệu minh họa"` ở chế độ demo.
