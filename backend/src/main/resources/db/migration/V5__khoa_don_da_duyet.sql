-- V5: đơn đã duyệt là bất biến. Không thêm bảng, không sửa V1-V4.

-- 1. Dòng thuốc: khi đơn đã duyệt thì không thêm, không xóa, không đổi thuốc hay số lượng.
--    Khóa dòng đơn trước khi đọc trạng thái, để không lọt khi dược sĩ đang duyệt cùng lúc.
CREATE OR REPLACE FUNCTION fn_khoa_dong_da_duyet() RETURNS trigger AS $$
DECLARE tt varchar(15);
BEGIN
  IF TG_OP IN ('UPDATE','DELETE') THEN
    SELECT trang_thai INTO tt FROM don_thuoc WHERE id = OLD.don_thuoc_id FOR SHARE;
    IF tt = 'DA_DUYET' THEN RAISE EXCEPTION 'L1: don da duyet, khong duoc sua hoac xoa dong thuoc'; END IF;
  END IF;
  IF TG_OP IN ('INSERT','UPDATE') THEN
    SELECT trang_thai INTO tt FROM don_thuoc WHERE id = NEW.don_thuoc_id FOR SHARE;
    IF tt = 'DA_DUYET' THEN RAISE EXCEPTION 'L1: don da duyet, khong duoc them dong thuoc'; END IF;
    RETURN NEW;
  END IF;
  RETURN OLD;   -- xóa cả đơn (cascade): đơn không còn nên tt là NULL, được phép
END $$ LANGUAGE plpgsql;
CREATE TRIGGER trg_khoa_them_xoa_dong BEFORE INSERT OR DELETE ON dong_don_thuoc
  FOR EACH ROW EXECUTE FUNCTION fn_khoa_dong_da_duyet();

-- 2. Trạng thái đơn chỉ đi đúng chiều; không mở lại đơn đã duyệt để sửa rồi duyệt lại
CREATE FUNCTION fn_kiem_trang_thai_don() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.trang_thai NOT IN ('DANG_DOC','CHO_XAC_NHAN') THEN
      RAISE EXCEPTION 'L1: don moi phai bat dau tu DANG_DOC hoac CHO_XAC_NHAN'; END IF;
    RETURN NEW;
  END IF;
  IF NEW.trang_thai <> OLD.trang_thai AND (OLD.trang_thai, NEW.trang_thai) NOT IN (
      ('DANG_DOC','CHO_XAC_NHAN'), ('CHO_XAC_NHAN','CHO_DUYET'),
      ('CHO_DUYET','DA_DUYET'), ('CHO_DUYET','TU_CHOI'), ('CHO_DUYET','KHUYEN_DI_KHAM'),
      ('DA_DUYET','TU_CHOI'), ('DA_DUYET','KHUYEN_DI_KHAM')) THEN      -- hai dòng cuối: thu hồi duyệt nhầm
    RAISE EXCEPTION 'L1: khong duoc chuyen don tu % sang %', OLD.trang_thai, NEW.trang_thai;
  END IF;
  -- Đổi ngày kê sau khi duyệt sẽ kéo dài hạn 5 ngày của đơn
  IF OLD.trang_thai = 'DA_DUYET' AND NEW.ngay_ke IS DISTINCT FROM OLD.ngay_ke THEN
    RAISE EXCEPTION 'L2: don da duyet, khong duoc doi ngay ke'; END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
CREATE TRIGGER trg_kiem_trang_thai_don BEFORE INSERT OR UPDATE ON don_thuoc
  FOR EACH ROW EXECUTE FUNCTION fn_kiem_trang_thai_don();

-- 3. Khi đặt thuốc: khóa cả đơn, để không đặt lọt lúc dược sĩ đang thu hồi
CREATE OR REPLACE FUNCTION fn_khoa_thuoc_khi_dat() RETURNS trigger AS $$
BEGIN
  PERFORM 1 FROM dong_don_thuoc dd JOIN thuoc t ON t.id = dd.thuoc_id
    JOIN don_thuoc d ON d.id = dd.don_thuoc_id
   WHERE dd.id = NEW.dong_don_id FOR SHARE OF t, d;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
