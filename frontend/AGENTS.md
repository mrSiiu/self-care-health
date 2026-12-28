<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Giao diện nhà thuốc

- Giữ hệ nhận diện riêng của dự án. Dùng luồng tìm sản phẩm, xem điều kiện mua, gửi đơn thuốc, giỏ và checkout.
- Đọc trạng thái giá, tồn, đơn và quyền mua từ backend khi tính năng đã nối API. Gắn nhãn dữ liệu giả trong chế độ demo.
- Trợ lý hỏi đáp có lối chuyển nhân viên và màn xem trước phần tóm tắt. Tách giao diện trợ lý khỏi quyền thay đổi giỏ hoặc xác nhận đơn.
- Chạy `npm run check` từ `frontend/`.

## Luồng mua thuốc hai nhánh

- Đọc [Dual-Track Conversion Pattern](dual-track-conversion-pattern.md) và [hợp đồng API](../docs/backend-api.md) trước khi sửa thẻ sản phẩm, trang chi tiết thuốc, luồng gửi đơn, mini-cart hoặc checkout. Dùng các tiêu chí nghiệm thu trong pattern khi rà soát thay đổi.
- Dùng chung logic chọn nhãn và CTA giữa thẻ sản phẩm và trang chi tiết. Đọc trường `prescription` để chọn nhánh OTC hoặc ETC. Trong chế độ API, chỉ bật hành động mua hoặc giữ khi dữ liệu backend xác nhận đủ điều kiện. Hiển thị trạng thái chờ và lối thử lại khi chưa lấy được dữ liệu.
- OTC có dòng đã duyệt và còn số lượng mới được thêm vào giỏ. OTC chưa đủ điều kiện dẫn đến gặp dược sĩ. ETC cần đơn bác sĩ đã duyệt, còn hạn và còn số lượng. ETC đủ điều kiện chỉ được giữ, nhận và thanh toán tại quầy.
- Chỉ hiển thị **Đang chờ dược sĩ duyệt** sau khi khách xác nhận và backend trả trạng thái tương ứng. Hiển thị yêu cầu ETC đang xử lý thành thẻ riêng ngoài tổng tiền. Tách lượt xác nhận khi các dòng khác đơn thuốc, chi nhánh hoặc phương thức nhận/thanh toán.
- Gọi API qua [`lib/api-client.ts`](src/lib/api-client.ts). Khi gửi lại cùng nội dung checkout, dùng lại khóa idempotency. Khi backend báo xung đột, tải lại giá, tồn và quyền mua, giữ các lựa chọn còn hợp lệ và chỉ rõ dòng cần xem lại.
- Chỉ mở các biến thể như gửi đơn không đăng nhập, tải nhiều ảnh, hẹn giờ gọi lại hoặc thanh toán qua SMS/Zalo khi hợp đồng nghiệp vụ và API đã hỗ trợ.
