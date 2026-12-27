-- Dữ liệu chi nhánh và tồn kho lô cục bộ (dev/demo) để kiểm thử luồng đặt thuốc
-- cùng danh mục thuốc thật từ Cục Quản lý Dược (import-dav.sql).
-- KHÔNG chứa tài khoản thật, mật khẩu hay thông tin định danh cá nhân.
-- Chạy idempotent: gọi lại nhiều lần không sinh trùng.

BEGIN;

INSERT INTO nha_thuoc (ten, dia_chi, gio_mo_cua)
SELECT v.ten, v.dia_chi, v.gio_mo_cua
FROM (VALUES
  ('Nhà thuốc Đèn Sáng', '12 phố Minh Họa, quận Hai Bà Trưng, Hà Nội', '07:00 - 23:00'),
  ('Nhà thuốc Góc Phố', '45 ngõ Minh Họa, quận Đống Đa, Hà Nội', '08:00 - 22:00'),
  ('Nhà thuốc Cổng Trường', '3 đường Minh Họa, quận Hoàng Mai, Hà Nội', 'Mở cả đêm')
) AS v(ten, dia_chi, gio_mo_cua)
WHERE NOT EXISTS (
  SELECT 1 FROM nha_thuoc n WHERE n.ten = v.ten
);

INSERT INTO ton_kho (nha_thuoc_id, thuoc_id, so_lo, han_dung, so_luong)
SELECT n.id, t.id, 'DEV-DAV-2026', DATE '2028-12-31', 100
FROM nha_thuoc n
CROSS JOIN thuoc t
WHERE n.ten IN ('Nhà thuốc Đèn Sáng', 'Nhà thuốc Góc Phố', 'Nhà thuốc Cổng Trường')
ON CONFLICT (nha_thuoc_id, thuoc_id, so_lo) DO NOTHING;

COMMIT;
