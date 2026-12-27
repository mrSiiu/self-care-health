# Trạm Thuốc Xa Nhà

Giao diện web gửi đơn thuốc, quản lý tủ thuốc và nhắc uống thuốc cho sinh viên, du học sinh, người đi làm xa nhà.
Next.js (App Router), TypeScript, Tailwind CSS v4. Toàn bộ dữ liệu là dữ liệu minh họa.

## Chạy

Cần Node.js 20.9 trở lên. Chạy lệnh trong thư mục chứa `package.json`; đứng ở thư mục ngoài, npm sẽ báo `ENOENT`.

```bash
cd frontend
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Lệnh

| Lệnh                          | Việc                                                          |
| ----------------------------- | ------------------------------------------------------------- |
| `npm run dev`                 | Chạy khi phát triển                                           |
| `npm run check`               | Kiểm tra kiểu, ESLint, test và build. Chạy trước khi đẩy code |
| `npm test`                    | Test quy tắc mua thuốc (L1, L2)                               |
| `npm run format`              | Định dạng code bằng Prettier                                  |
| `npm run images -- <thư mục>` | Nén ảnh gốc thành WebP                                        |

## Cấu trúc

```
scripts/optimize-images.mjs   Nén ảnh giao diện
src/
  app/                        Chỉ khai báo đường dẫn, tiêu đề, khung trang
    (trang-chu)/
    (chuc-nang)/
      (nguoi-dung)/           Trang của người dùng
      (dung-chung)/           Trang nhiều vai trò cùng dùng
      duoc-si/  bac-si/  quan-tri/   Mỗi vai trò có layout chặn quyền riêng
  features/                   Mỗi nghiệp vụ một thư mục
    home  dashboard  prescriptions  cabinet  reminders  medicines
    orders  consultation  travel  profile  care-circle  admin  auth
  components/                 Thành phần không chứa nghiệp vụ
    layout/  media/  ui/
  store/                      state.ts (dữ liệu), rules.ts (quy tắc mua thuốc), index.tsx (hành động)
  lib/                        Hàm dùng chung, kho ảnh đơn thuốc
  config/nav.ts               Menu và vai trò
  mocks/                      Dữ liệu minh họa, bỏ đi khi có API
  types/                      Kiểu dữ liệu
  assets/images/              Ảnh giao diện đã nén
```

Tên trong ngoặc như `(nguoi-dung)` chỉ để gom nhóm, không xuất hiện trên đường dẫn.

## Ảnh

**Ảnh giao diện** nằm trong `src/assets/images`, không để ở `public/`. Khâu build gắn mã băm vào tên file nên trình duyệt lưu đệm lâu dài được. Máy chủ trả AVIF hoặc WebP theo đúng cỡ màn hình.

Để thay bằng ảnh thật:

1. Đặt ảnh gốc ở một thư mục ngoài repo, giữ tên như `hero_room.jpg`, `step_upload.png`.
2. Chạy `npm run images -- ../anh-goc`.
3. Chỉnh vị trí dòng thuốc trong `src/mocks/index.ts` (`SAMPLE_OCR[].box`, tính theo %) và vị trí khuôn mặt trong `src/features/profile/user-avatar.tsx`.

**Ảnh đơn thuốc người dùng tải lên** là dữ liệu sức khỏe, không bao giờ nằm trong repo. Ảnh được nén trên máy người dùng, bỏ vị trí GPS, rồi lưu qua `src/lib/prescription-images.ts`. Hiện file này dùng IndexedDB; khi có backend thì đổi sang kho lưu trữ riêng tư.

## Trang

| Vai trò    | Đường dẫn                                                                                                                                                                                                        |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Người dùng | `/tong-quan` `/gui-don` `/vi-don` `/tu-thuoc` `/lich-nhac` `/tra-cuu` `/tra-cuu/[slug]` `/kiem-tra-so-dang-ky` `/gio-hang` `/don-cua-toi` `/tu-van` `/sap-het` `/mang-di-nuoc-ngoai` `/the-khan-cap` `/theo-doi` |
| Dược sĩ    | `/duoc-si` `/tu-van`                                                                                                                                                                                             |
| Bác sĩ     | `/bac-si`                                                                                                                                                                                                        |
| Quản trị   | `/quan-tri` `/quan-tri/danh-muc`                                                                                                                                                                                 |

Trang chủ, `/tra-cuu` và `/kiem-tra-so-dang-ky` xem được khi chưa đăng nhập. Các trang còn lại cần đúng vai trò.

## Tài khoản demo

Đăng nhập ở `/dang-nhap`, mật khẩu chung `demo1234`. Cũng có thể bấm thẳng vào thẻ tài khoản.

| Vai trò    | Email                 |
| ---------- | --------------------- |
| Người dùng | `minhan@example.com`  |
| Dược sĩ    | `maichi@example.com`  |
| Bác sĩ     | `thuha@example.com`   |
| Quản trị   | `quantri@example.com` |

`duclong@example.com` (dược sĩ) và `quangvinh@example.com` (bác sĩ) chỉ vào được sau khi quản trị viên xác minh. Mỗi tab giữ phiên riêng, nên có thể mở hai vai trò cạnh nhau. Nút tài khoản ở góc phải có mục đổi tài khoản, đăng xuất và khôi phục dữ liệu mẫu.

## Thử luồng chính

1. Đăng nhập Người dùng: `/gui-don`, chọn "Thử với đơn mẫu", khớp từng dòng, gửi đơn.
2. Đăng nhập Dược sĩ: mở đơn vừa gửi, đánh dấu đã đối chiếu, duyệt. Đơn DT-1058 bị chặn vì người bệnh dị ứng.
3. Đăng nhập lại Người dùng: `/vi-don` cho giữ thuốc kê đơn và thêm thuốc không kê đơn vào giỏ, tối đa đúng số lượng đã duyệt.

## Quy tắc mua thuốc

Hàm `purchaseAction` trong `src/store/rules.ts` là nơi duy nhất quyết định nút mua, theo bảng "Nút mua" của `docs/thiet-ke.md`. Giỏ hàng và bước đặt hàng xét lại bằng chính hàm này. Khi nối API thì thay bằng trường `purchaseAction` của backend.

Với dữ liệu mẫu, mở `/tra-cuu/<mã thuốc>`:

| Mã thuốc                   | Nút                                                                  |
| -------------------------- | -------------------------------------------------------------------- |
| bất kỳ, khi chưa đăng nhập | Đăng nhập để gửi đơn                                                 |
| `omeprazole-20`            | Gửi đơn thuốc                                                        |
| `montelukast-10`           | Giữ tại nhà thuốc, hoặc "Đã đủ, xem giỏ hàng" khi giỏ đã đủ số lượng |
| `paracetamol-500`          | Gặp dược sĩ                                                          |
| `oresol`                   | Thêm vào giỏ                                                         |
| `salbutamol-xit`           | Đơn hết hạn, cần đi khám lại                                         |

## Triển khai

```bash
docker build -t tram-thuoc-xa-nha .
docker run -p 3000:3000 tram-thuoc-xa-nha
```

Đặt sau reverse proxy có HTTPS. Header bảo mật khai báo trong `next.config.ts`.

## Chưa có

- Backend và đăng nhập thật. Trang đăng nhập chỉ so mật khẩu demo ngay trên trình duyệt, không có tính bảo mật. `RoleGate` chỉ ẩn hiện giao diện, máy chủ phải tự kiểm tra quyền.
- Mô hình đọc đơn thuốc. Ảnh mẫu dùng kết quả dựng sẵn, ảnh tự chọn phải nhập tay.
- Thông báo đẩy cho lịch nhắc và tái khám.
- Ngày "hôm nay" cố định là 27/12/2026 (`DEMO_TODAY` trong `src/mocks/index.ts`).
