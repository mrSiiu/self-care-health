---
name: "Trạm Thuốc Xa Nhà — PharmEasy Design System"
description: "Clean clinical e-pharmacy design system modeled on pharmeasy.in with Signature Teal (#10847e), crisp light surfaces (#f4f7f6 / #ffffff), Ice-Blue highlight tints (#eef4ff), and Inter / Open Sans typography."
---

# Design System: Trạm Thuốc Xa Nhà (PharmEasy Design System)

Tài liệu nguồn duy nhất (single source of truth) áp dụng toàn bộ **PharmEasy (`pharmeasy.in`) Design System** cho **Trạm Thuốc Xa Nhà** — thay thế hoàn toàn hệ màu/font/nét bo cũ.

> Toàn bộ biến màu, bo góc, bóng đổ và kiểu chữ trong tệp này đồng bộ 1-1 với `frontend/src/app/globals.css` (`@theme`) và `frontend/src/components/ui/index.tsx`.

## 1. Visual Theme & Atmosphere

- **Tỉ lệ thị giác 60–30–10 chuẩn nhà thuốc số**: 60% nền trắng sạch và xám lâm sàng nhẹ (`#ffffff`, `#f4f7f6`), 30% chữ xám than đậm và đường viền sắc nét (`#30363c`, `#4f585e`, `#dfe3e6`), 10% xanh teal y tế đặc trưng (`#10847e`) cùng các sắc thái trạng thái rõ ràng.
- **Sắc nét, phẳng và đáng tin cậy**: Bỏ hoàn toàn đường cong hữu cơ, họa tiết lá cây, tông đào ấm cũ. Mọi khối nội dung tách lớp bằng nền `#f4f7f6` / `#eef4ff` kết hợp viền `1px #dfe3e6` và đổ bóng tối giản (`shadow-card`).
- **Tối ưu tra cứu và hành động nhanh**: Thanh tìm kiếm thuốc/hoạt chất nổi bật, chọn chi nhánh rõ ràng, nút hành động trực diện `#10847e` (`8px` radius), thẻ thuốc gọn gàng (`12px` radius). Giữ nội dung sạch, **không** đưa flash sale, vòng quay hay khuyến mãi gây nhiễu.

## 2. Color Palette & Roles

### Primary Brand (Clinical Teal)
- **Signature Teal (`#10847e`, `--color-pe-teal`)**: Màu thương hiệu chính — nút CTA chính (`.btn-primary`, `.btn-teal`), logo, trạng thái điều hướng active, link, biểu tượng nổi bật và viền focus bàn phím.
- **Dark Teal (`#0b6661`, `--color-pe-teal-dark`)**: Trạng thái hover của nút chính, đầu tối gradient hero/banner và nền toast thông báo.
- **Deep Teal (`#084d49`, `--color-pe-teal-deep`)**: Nền footer và khối tối (nhắc múi giờ).
- **Mint Soft (`#e6f4f3`, `--color-pe-teal-soft`)**: Nền hover menu/nút phụ, badge `Không kê đơn` / `Đã duyệt`, bong bóng tin nhắn nhận được.
- **Ice-Blue Tint (`#eef4ff`, `--color-pe-tint`)**: Mảng nền nhấn đặc trưng kiểu PharmEasy cho banner gửi đơn thuốc và section tình huống/thông tin nổi bật.

### Neutrals & Surfaces
- **Pure White (`#ffffff`)**: Nền thẻ thuốc, card, modal, drawer, header cố định (`72px`).
- **Clinical Surface (`#f4f7f6`, `--color-pe-surface`)**: Nền canvas làm việc chính và nền các section xen kẽ để thẻ trắng nổi rõ.
- **Deep Charcoal Ink (`#30363c`, `--color-pe-ink`)**: Tiêu đề (`h1`–`h3`), tên thuốc, giá tiền và thông tin nhấn mạnh.
- **Charcoal Slate Body (`#4f585e`, `--color-pe-body`)**: Nội dung văn bản chính, nhãn form và câu hỏi/trả lời.
- **Cool Slate Muted (`#6e7b85`, `--color-pe-muted`)**: Metadata phụ, quy cách, ghi chú nhỏ đạt độ tương phản AA trên nền trắng.
- **Cool Gray Subtle (`#8897a2`, `--color-pe-subtle`)**: Placeholder trong input, nền công tắc tắt (`Toggle`), icon hỗ trợ.
- **Divider Border (`#dfe3e6`, `--color-pe-border`)**: Đường viền `1px` cho card, bảng, header và đường kẻ phân cách danh sách.
- **Strong Border (`#c5cdd3`, `--color-pe-border-strong`)**: Viền input/select (`.field`) và viền nét đứt của trạng thái rỗng (`Empty`).

### Accents & Functional Status States
- **Soft Coral (`#f47779`, `--color-pe-coral`)**: Viền nhấn cảnh báo và điểm nhấn phụ.
- **Danger Red (`#d9383a`, `--color-pe-danger`)** trên **Danger Soft (`#fdecec`, `--color-pe-danger-soft`)**: Cảnh báo cấp cứu **115** (`role="alert"`), dị ứng, cần bổ sung, lỗi form, đã hủy.
- **Amber Text (`#b45309`, `--color-pe-amber`)** trên **Amber Soft (`#fff4e5`, `--color-pe-amber-soft`)**: Badge `Thuốc kê đơn`, `Chờ dược sĩ duyệt`, `Dữ liệu minh họa`.
- **Amber Accent (`#f7941d`, `--color-pe-amber-accent`)**: Điểm nhấn số bước / cảnh báo nhẹ kiểu PharmEasy.
- **Success Green (`#16866d`, `--color-pe-success`)** trên **Success Soft (`#e7f6f1`, `--color-pe-success-soft`)**: Xác nhận hoàn tất / đã kiểm duyệt.

```yaml
colors:
  primary: "#10847e"
  on-primary: "#ffffff"
  primary-dark: "#0b6661"
  primary-deep: "#084d49"
  primary-soft: "#e6f4f3"
  tint: "#eef4ff"
  surface: "#ffffff"
  surface-soft: "#f4f7f6"
  on-surface: "#30363c"
  on-surface-body: "#4f585e"
  on-surface-muted: "#6e7b85"
  subtle: "#8897a2"
  border: "#dfe3e6"
  border-strong: "#c5cdd3"
  coral: "#f47779"
  danger: "#d9383a"
  danger-soft: "#fdecec"
  amber: "#b45309"
  amber-accent: "#f7941d"
  amber-soft: "#fff4e5"
  success: "#16866D"
  success-soft: "#e7f6f1"
```

## 3. Typography Rules

- **Font stack**: `"Inter", "Open Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif` — kiểu chữ không chân hình học gọn gàng, tối ưu đọc tên thuốc, hoạt chất, hàm lượng và giá tiền trên mọi kích thước màn hình.
- **Icon system**: **Flaticon UIcons — Solid Rounded** (`@flaticon/flaticon-uicons/css/solid/rounded.css`, class `fi fi-sr-*`, dùng qua adapter [icons.tsx](frontend/src/components/ui/icons.tsx) và class `.ui-icon` đồng bộ với Tailwind `size-3` đến `size-8`). Ghi nguồn `Uicons by Flaticon` tại footer.
- **Canh số đều (`tabular-nums`)**: Bắt buộc cho giá tiền (`đ`), số lượng trong giỏ, số bước quy trình, khoảng cách `km` và giờ nhắc thuốc.
- **Cân bằng dòng (`text-wrap: balance`)**: Áp dụng cho `h1`, `h2`, `h3`.

| Cấp độ | Font Weight | Desktop Size / Line Height | Mobile Size / Line Height | Sử dụng |
| --- | --- | --- | --- | --- |
| Hero Display (`h1`) | `700` | `48px` (`3rem`) / `1.15` | `36px` (`2.25rem`) / `1.2` | Tiêu đề hero trang chủ |
| Page Title (`h1`) | `700` | `32px–36px` / `1.22` | `28px` / `1.25` | `PageHeader`, `Banner` |
| Section Heading (`h2`) | `700` | `30px–36px` / `1.25` | `24px` / `1.3` | Tiêu đề khối trang chủ |
| Card / Drawer Title (`h2`/`h3`) | `600` | `18px–20px` / `1.35` | `16px–18px` / `1.35` | Tên thẻ thuốc, nhóm thuốc, drawer AI |
| Body (`p`, base) | `400` | `16px` (`1rem`) / `24px` | `16px` (`1rem`) / `24px` | Nội dung chính, mô tả, hội thoại |
| Button / Link Label | `600` | `15px–16px` / `1.25` | `15px–16px` / `1.25` | Nút hành động chính/phụ |
| Badge / Meta / Caption | `600` (badge), `400` (meta) | `13px–14px` / `20px` | `13px–14px` / `20px` | Nhãn trạng thái, `Dữ liệu minh họa`, phụ chú |
| Cart Count Micro | `700` | `12px` / `1` | `12px` / `1` | Huy hiệu số lượng giỏ hàng |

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
```

## 4. Component Stylings

### Core Primitives
- **Buttons (`.btn`)**: Cao tối thiểu `44px` (`min-h-11`), bo góc `8px` (`--radius-field`), padding `px-5 py-2`, `font-semibold`, `whitespace-nowrap`, disabled `opacity-50`.
  - `.btn-primary` / `.btn-teal`: Nền `#10847e`, chữ trắng, hover `#0b6661`.
  - `.btn-outline`: Nền trắng, viền `1px #10847e`, chữ `#10847e`, hover `#e6f4f3`.
  - `.btn-quiet`: Không viền, chữ `#10847e`, hover `#e6f4f3`.
- **Inputs & Selects (`.field`)**: Cao tối thiểu `44px` (`min-h-11`), bo góc `8px`, nền trắng, viền `1px #c5cdd3`, chữ `#30363c`, placeholder `#8897a2`, focus ring `2px solid #10847e`.
- **Cards (`Card`)**: Bo góc `12px` (`--radius-card`), nền trắng, viền `1px #dfe3e6`, padding `20px` mobile / `24px` desktop, đổ bóng `--shadow-card: 0 2px 8px rgba(48, 54, 60, 0.06)`.
- **Badges (`Badge`, `RxBadge`, `RxStatusBadge`, `OrderStatusBadge`)**: Bo góc `6px` (`rounded-md`), icon `16px` đi kèm chữ rõ nghĩa, 5 tông chuẩn: `teal`, `amber`, `danger`, `tint`, `gray`.
- **Navigation (`SiteHeader`)**: Sticky top 2 hàng nền trắng sạch (`108px` desktop):
  - Hàng 1 (`64px`, viền đáy `1px #dfe3e6`): Logo xếp chồng (`Chăm sóc xa nhà` nghiêng nhỏ phía trên `Trạm Thuốc Xa Nhà`), vạch ngăn dọc, bộ chọn chi nhánh dạng `Nhận / giao từ · Nhà thuốc Đèn Sáng >` đồng bộ với trang chủ, badge `Dữ liệu minh họa` (`amber`), cụm phải gồm `Xin chào, Đăng nhập` (hoặc menu tài khoản), `Hỏi đáp AI`, `Giỏ hàng`.
  - Hàng 2 (`44px`, căn giữa, viền đáy `1px #dfe3e6`): `Tra cứu thuốc ⌄`, `Nhóm thuốc ⌄`, `Gửi đơn thuốc ⌄`, `Tư vấn dược sĩ`, `Tủ thuốc & Lịch nhắc ⌄`, `Tiện ích xa nhà ⌄`, `Hỏi đáp AI`.

### Domain Components
- **White Overlapping-Search Heading (Hero)**: Nền trắng sạch viền đáy `1px #dfe3e6`, ảnh dược sĩ địa phương bên trái + tiêu đề lớn `#10847e` (`Dược sĩ xem đơn thuốc`), phụ đề `#4f585e` và pill viền mảnh `THUỐC RÕ NGUỒN GỐC · DƯỢC SĨ DUYỆT ĐƠN`. Ngay bên dưới là thẻ tìm kiếm nổi 2 tầng chồng nhẹ: thanh tìm kiếm lớn có vạch nhấn `2px #10847e` nửa trái đáy + gợi ý trực tiếp (`role="combobox"`), nối với thẻ trắng phía dưới `Hoặc thực hiện nhanh qua` gồm 2 nút viền mảnh cân bằng (`Trợ lý hỏi đáp AI` | `Gửi đơn thuốc`).
- **Service Offerings Strip (`Khám phá dịch vụ của chúng tôi`)**: Dải 9 thẻ ngang trên nền trắng (`grid-cols-3 sm:grid-cols-5 lg:grid-cols-9`), thẻ vuông bo góc `12px` gradient trắng → `#eef4ff/70`, icon **Flaticon Solid Rounded** trong nền tròn `#e6f4f3`, dải ribbon cam-san hô sát mép trên giữa (`Dược sĩ duyệt`, `AI hỗ trợ`, `Đúng giờ`, `Mã QR` — không dùng nhãn giảm giá ảo).
- **Trust Banner (`TrustBanner`)**: Dải ngang nền `#f4f7f6` viền đáy `1px #dfe3e6`, cột trái nêu tiêu đề tin cậy + logo mini **Trạm Thuốc Xa Nhà** + pill `Dữ liệu minh họa`; cột phải gồm 4 trụ cột có vạch chia dọc trên desktop (`100% rõ nguồn gốc`, `Dược sĩ duyệt đơn`, `So trùng hoạt chất`, `Giữ tại nhà thuốc`), dùng icon **Flaticon Solid Rounded** trong ô trắng viền mảnh. Không dùng số lượt tải/đánh giá giả.
- **Category Carousel (`Mua theo danh mục`)**: Dải cuộn ngang kiểu *Shop by Category* gồm các thẻ vuông nền trắng tinh (`aspect-square`, `138px` mobile / `152px` desktop, bo góc `12px`, viền mảnh `#dfe3e6/75`, đổ bóng `shadow-card`) chứa **ảnh sản phẩm studio nền `#FFFFFF` riêng biệt không nhãn hiệu** (`cat_*.webp` lưu cục bộ trong `frontend/src/assets/images/`). Dưới thẻ chỉ hiện nhãn tiếng Việt gọn gàng 1–2 dòng; thẻ đầu tiên gắn pill hồng-san hô `Phổ biến`; hai mép cuộn có lớp mờ trắng và nút tròn tối `<` / `>` (`bg-pe-ink/85 text-white`).
- **Medicine Card (`MedicineCard`)**: Thẻ trắng bo góc `12px` viền `#dfe3e6`, ảnh `16:10`, badge `Không kê đơn` (`teal`) / `Thuốc kê đơn` (`amber`), giá tiền `#30363c` `tabular-nums`, nút `BuyButton` tự đổi nhãn theo luật L1/L2.
- **Prescription Upload Banner**: Nền `#eef4ff` (`pe-tint`), viền `#dfe3e6`, bo góc `12px`, trình bày rõ 4 bước bằng nhãn trắng viền `#dfe3e6`, CTA `#10847e`.
- **Floating AI Intake Chatbot Drawer (`Trợ lý hỏi đáp`)**:
  - Nút mở nổi góc dưới phải (`rounded-full`, `#10847e`, hover `#0b6661`, đổ bóng `--shadow-elevated`).
  - Drawer trượt bên phải (`420px`, bo góc `12px`, viền `#dfe3e6`, header `#10847e` có badge `Minh họa` `amber` và dải ranh giới an toàn cố định).
  - Hội thoại thích ứng kiểu Ada với nút chọn nhanh viền `#10847e`, thẻ xem trước tóm tắt nền trắng viền `#10847e/35`, cảnh báo đỏ cấp cứu `115` nền `#fdecec` chữ `#d9383a`. Hoàn toàn tách biệt khỏi giỏ hàng và checkout.

## 5. Layout Principles

- **Chiều rộng khung chính**: `max-w-7xl` (`1280px`), padding ngang `16px` mobile / `24px` desktop.
- **Lưới cơ bản**: Hệ `4px` / `8px` của Tailwind v4; gap `12px` / `16px` / `24px`.
- **Độ phân cách phẳng & sạch**: Giữa các section dùng viền `1px #dfe3e6` hoặc đổi nền giữa `#ffffff`, `#f4f7f6`, `#eef4ff`, `#084d49` — **không** dùng SVG sóng cong hay họa tiết trang trí thừa.
- **Mục tiêu chạm tối thiểu**: `44×44px` (`min-h-11`, `size-11`).
- **Hỗ trợ tiếp cận & in ấn**: Skip link `Đến nội dung chính`, `aria-live="polite"`, `prefers-reduced-motion`, `@media print` (ẩn `.no-print`).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 48px
  page-margin: 24px
  header-height: 108px
rounded:
  card: 12px
  field: 8px
  badge: 6px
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

## 6. Design System Notes for Stitch Generation

- **Atmosphere keywords**: Clean clinical e-pharmacy inspired by pharmeasy.in, Signature Teal (`#10847e`), pure white cards over Clinical Surface (`#f4f7f6`), soft Ice-Blue highlight banners (`#eef4ff`), crisp `12px`/`8px` geometry, `Inter` / `Open Sans` typography, zero organic curves, zero flash-sale clutter.
- **Canonical colors**: `#10847e` (primary teal), `#0b6661` (teal dark), `#084d49` (teal deep), `#e6f4f3` (mint soft), `#eef4ff` (ice-blue tint), `#f4f7f6` (surface), `#30363c` (ink), `#4f585e` (body), `#6e7b85` (muted), `#8897a2` (subtle), `#dfe3e6` (border), `#c5cdd3` (border strong), `#f47779` (coral), `#d9383a` / `#fdecec` (danger), `#b45309` / `#fff4e5` (amber), `#16876e` / `#e7f6f1` (success).
- **Reusable Prompts cho Stitch**:
  1. **Storefront Homepage (`1280×1800`)**: *"Design a clean Vietnamese online pharmacy storefront homepage for 'Trạm Thuốc Xa Nhà' using the full PharmEasy design system in DESIGN.md (#10847e Signature Teal, #f4f7f6 surface, #eef4ff highlight banner, #dfe3e6 borders, Inter/Open Sans, 12px/8px radii, NO curved waves, NO peach/botanical theme, NO flash sales). Include sticky 2-row white header (64px utility bar with stacked logo, branch selector, login, 'Hỏi đáp AI', cart + 44px centered category nav), clean white editorial heading with pharmacist portrait and 2-tier overlapping floating search card (teal accent hairline + 'Hoặc thực hiện nhanh qua' with 'Trợ lý hỏi đáp AI' and 'Gửi đơn thuốc'), 8 category cards, 6 branch-stocked medicine cards with Rx/OTC badges and rule-aware CTA buttons, #eef4ff 4-step prescription banner, and bottom-right floating AI button."*
  2. **Medicine Search & Detail (`1280×1024`)**: *"Design the Vietnamese medicine search and detail screen for 'Trạm Thuốc Xa Nhà' using PharmEasy DESIGN.md tokens. Crisp #f4f7f6 background, #ffffff bordered cards, #10847e primary buttons, active ingredient metadata table, registration number, branch stock availability cards, and rule-based purchase CTA button."*
  3. **Ada-Style AI Intake Chatbot Drawer & Handoff Preview (`1280×900`)**: *"Design the 'Trạm Thuốc Xa Nhà' storefront softly dimmed behind a 420px right-side AI intake drawer following PharmEasy DESIGN.md (#10847e header with amber 'Minh họa' badge, fixed safety disclaimer, Ada-style single-question prompt with #10847e outlined choice buttons, structured summary handoff preview card with #10847e consent CTA and outline cancel button, zero cart/checkout controls)."*

## 7. Domain & AI Safety Guardrails (Quick Reference)

- **L1 — Không đơn đã duyệt thì không đặt được thuốc**: Mọi nút mua đi qua `purchaseAction` từ backend/store.
- **L2 — Thuốc kê đơn chỉ nhận tại quầy**: Cần đơn bác sĩ còn hạn `≤ 5 ngày`, không giao hàng/trả online; phiếu dược sĩ không mở khóa thuốc kê đơn.
- **L3 — AI chỉ thu thập thông tin, tóm tắt & chuyển tiếp**: Tuyệt đối không chẩn đoán, không đưa xác suất bệnh, không gợi ý thuốc/liều, không tự thêm thuốc vào giỏ hàng.
- **Độc lập luồng**: Chatbot hỏi đáp và checkout/giỏ hàng tách biệt hoàn toàn. Không đưa transcript, ảnh đơn hay định danh cá nhân vào URL, log hoặc analytics.
- **Dữ liệu minh họa**: Luôn gắn nhãn `"Dữ liệu minh họa"` ở chế độ demo.