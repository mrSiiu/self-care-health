-- V4: bịt các đường vòng qua luật L2. Không thêm bảng, không sửa V1-V3.

-- 1. Không cho đổi loại đơn hoặc chủ đơn sau khi tạo
CREATE FUNCTION fn_khoa_loai_don() RETURNS trigger AS $$
BEGIN RAISE EXCEPTION 'L2: khong duoc doi loai hoac chu cua don, hay tao don moi'; END $$ LANGUAGE plpgsql;
CREATE TRIGGER trg_khoa_loai_don BEFORE UPDATE ON don_thuoc FOR EACH ROW
  WHEN ((OLD.loai, OLD.nguoi_dung_id) IS DISTINCT FROM (NEW.loai, NEW.nguoi_dung_id))
  EXECUTE FUNCTION fn_khoa_loai_don();

-- 2. Kiểm phiếu: khóa dòng thuốc trước khi đọc nhãn, để không lọt khi quản trị viên đổi nhãn cùng lúc
CREATE OR REPLACE FUNCTION fn_kiem_phieu() RETURNS trigger AS $$
DECLARE la_ke_don boolean;
BEGIN
  IF NEW.thuoc_id IS NULL THEN RETURN NEW; END IF;
  SELECT ke_don INTO la_ke_don FROM thuoc WHERE id = NEW.thuoc_id FOR SHARE;
  IF la_ke_don AND EXISTS (SELECT 1 FROM don_thuoc
       WHERE id = NEW.don_thuoc_id AND loai = 'PHIEU_DUOC_SI') THEN
    RAISE EXCEPTION 'L2: phieu tu van khong duoc chua thuoc ke don';
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;

-- Tên xếp trước trg_kiem_dong_dat nên chạy trước: khóa nhãn thuốc khi đang đặt
CREATE FUNCTION fn_khoa_thuoc_khi_dat() RETURNS trigger AS $$
BEGIN
  PERFORM 1 FROM thuoc t JOIN dong_don_thuoc dd ON dd.thuoc_id = t.id
   WHERE dd.id = NEW.dong_don_id FOR SHARE OF t;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
CREATE TRIGGER trg_khoa_thuoc_khi_dat BEFORE INSERT OR UPDATE ON dong_dat_thuoc
  FOR EACH ROW EXECUTE FUNCTION fn_khoa_thuoc_khi_dat();

-- 3. Đổi thuốc sang kê đơn: phải xử lý xong phiếu đang mở và đơn đặt online trước.
--    Phiếu đã duyệt được giữ làm lịch sử; đặt mới từ phiếu đó vẫn bị trigger của V1 chặn.
CREATE FUNCTION fn_kiem_doi_ke_don() RETURNS trigger AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM dong_don_thuoc dd JOIN don_thuoc d ON d.id = dd.don_thuoc_id
      WHERE dd.thuoc_id = NEW.id AND d.loai = 'PHIEU_DUOC_SI'
        AND d.trang_thai IN ('DANG_DOC','CHO_XAC_NHAN','CHO_DUYET')) THEN
    RAISE EXCEPTION 'L2: con phieu tu van dang mo chua thuoc nay';
  END IF;
  IF EXISTS (SELECT 1 FROM dong_dat_thuoc x JOIN dat_thuoc o ON o.id = x.dat_thuoc_id
      JOIN dong_don_thuoc dd ON dd.id = x.dong_don_id JOIN don_thuoc d ON d.id = dd.don_thuoc_id
      WHERE dd.thuoc_id = NEW.id AND o.trang_thai NOT IN ('HOAN_TAT','DA_HUY')
        AND (d.loai = 'PHIEU_DUOC_SI' OR o.cach_nhan = 'GIAO_HANG' OR o.thanh_toan = 'ONLINE')) THEN
    RAISE EXCEPTION 'L2: con don dat chua xong chua thuoc nay';
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
CREATE TRIGGER trg_kiem_doi_ke_don BEFORE UPDATE ON thuoc FOR EACH ROW
  WHEN (NEW.ke_don AND NOT OLD.ke_don) EXECUTE FUNCTION fn_kiem_doi_ke_don();

-- 4. Đơn đã duyệt thì khóa thuốc và số lượng, tránh đặt thuốc A rồi đổi dòng thành thuốc B
CREATE FUNCTION fn_khoa_dong_da_duyet() RETURNS trigger AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM don_thuoc WHERE id = OLD.don_thuoc_id AND trang_thai = 'DA_DUYET') THEN
    RAISE EXCEPTION 'L1: don da duyet, khong duoc doi thuoc hoac so luong';
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
CREATE TRIGGER trg_khoa_dong_da_duyet BEFORE UPDATE ON dong_don_thuoc FOR EACH ROW
  WHEN ((OLD.thuoc_id, OLD.so_luong_duyet, OLD.don_thuoc_id) IS DISTINCT FROM
        (NEW.thuoc_id, NEW.so_luong_duyet, NEW.don_thuoc_id))
  EXECUTE FUNCTION fn_khoa_dong_da_duyet();
