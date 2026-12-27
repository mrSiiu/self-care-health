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
- Chạy npm run check từ frontend/.
