-- Vai trò và quyền chi nhánh cho bốn tài khoản demo. Do infra/seed-demo.ps1 gọi,
-- mã tài khoản truyền qua biến psql: customer, pharmacist, doctor, admin.
-- Chạy lại nhiều lần không tạo trùng.

BEGIN;

-- API và CSDL phải là cùng một hệ thống: đủ bốn tài khoản, đúng mã và email.
SELECT count(*) = 4 AS khop FROM nguoi_dung
WHERE (id, lower(email)) IN (
  (:'customer'::uuid, 'khachhang@demo.example'),
  (:'pharmacist'::uuid, 'duocsi@demo.example'),
  (:'doctor'::uuid, 'bacsi@demo.example'),
  (:'admin'::uuid, 'quantri@demo.example')
) \gset
\if :khop
\else
  DO $$ BEGIN RAISE EXCEPTION 'API va CSDL khong cung he thong. Kiem tra ApiUrl va Project.'; END $$;
\endif

UPDATE nguoi_dung SET vai_tro = 'NGUOI_DUNG' WHERE id = :'customer'::uuid;
UPDATE nguoi_dung SET vai_tro = 'DUOC_SI', da_xac_minh = true WHERE id = :'pharmacist'::uuid;
UPDATE nguoi_dung SET vai_tro = 'BAC_SI', da_xac_minh = true WHERE id = :'doctor'::uuid;
UPDATE nguoi_dung SET vai_tro = 'ADMIN', da_xac_minh = true WHERE id = :'admin'::uuid;

INSERT INTO quyen_chi_nhanh (nhan_vien_id, nha_thuoc_id, quyen)
SELECT :'pharmacist'::uuid, n.id, q.quyen
FROM nha_thuoc n
CROSS JOIN (VALUES ('LOOKUP'), ('ASSIST'), ('COUNTER'), ('TRANSFER'), ('INVOICE')) AS q(quyen)
WHERE n.ten IN ('Nhà thuốc Đèn Sáng', 'Nhà thuốc Góc Phố', 'Nhà thuốc Cổng Trường')
ON CONFLICT DO NOTHING;

COMMIT;

SELECT 'Thuoc: ' || count(*) FROM thuoc;
SELECT 'Chi nhanh: ' || count(*) FROM nha_thuoc;
SELECT 'Quyen chi nhanh cua duoc si: ' || count(*) FROM quyen_chi_nhanh WHERE nhan_vien_id = :'pharmacist'::uuid;
