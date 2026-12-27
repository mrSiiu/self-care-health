-- V3: các chức năng còn lại. Chạy sau V2, không sửa V1 và V2.

-- 1. Xác thực email, quên mật khẩu (chỉ lưu SHA-256)
CREATE TABLE token_tai_khoan (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nguoi_dung_id uuid NOT NULL REFERENCES nguoi_dung(id) ON DELETE CASCADE,
  loai varchar(20) NOT NULL CHECK (loai IN ('XAC_THUC_EMAIL','DAT_LAI_MAT_KHAU')),
  token_hash char(64) NOT NULL UNIQUE, het_han_luc timestamptz NOT NULL, da_dung_luc timestamptz
);
ALTER TABLE nguoi_dung
  ADD email_da_xac_thuc boolean NOT NULL DEFAULT false,
  ADD bi_khoa boolean NOT NULL DEFAULT false,
  ADD mui_gio varchar(40) NOT NULL DEFAULT 'Asia/Ho_Chi_Minh';

-- 2. Chứng chỉ hành nghề
CREATE TABLE chung_chi_hanh_nghe (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nguoi_dung_id uuid NOT NULL REFERENCES nguoi_dung(id) ON DELETE CASCADE,
  loai varchar(10) NOT NULL CHECK (loai IN ('DUOC_SI','BAC_SI')),
  so_chung_chi varchar(60) NOT NULL, noi_lam_viec varchar(200), tep_key varchar(255) NOT NULL,
  het_han date,
  trang_thai varchar(12) NOT NULL DEFAULT 'CHO_DUYET' CHECK (trang_thai IN ('CHO_DUYET','DA_DUYET','TU_CHOI')),
  admin_id uuid REFERENCES nguoi_dung(id), ly_do varchar(500), xu_ly_luc timestamptz,
  CHECK (trang_thai = 'CHO_DUYET' OR admin_id IS NOT NULL),
  CHECK (trang_thai <> 'TU_CHOI' OR ly_do IS NOT NULL)
);
CREATE UNIQUE INDEX uq_chung_chi_cho ON chung_chi_hanh_nghe (nguoi_dung_id, loai) WHERE trang_thai = 'CHO_DUYET';

-- 3. Tư vấn với dược sĩ
CREATE TABLE tu_van (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nguoi_dung_id uuid NOT NULL REFERENCES nguoi_dung(id),
  duoc_si_id uuid REFERENCES nguoi_dung(id),
  don_thuoc_id uuid UNIQUE REFERENCES don_thuoc(id),     -- phiếu tư vấn sinh ra, nếu có
  trang_thai varchar(12) NOT NULL DEFAULT 'CHO' CHECK (trang_thai IN ('CHO','DANG_TU_VAN','DA_DONG')),
  tao_luc timestamptz NOT NULL DEFAULT now(),
  CHECK (trang_thai <> 'DANG_TU_VAN' OR duoc_si_id IS NOT NULL)
);
CREATE TABLE tin_nhan_tu_van (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tu_van_id uuid NOT NULL REFERENCES tu_van(id) ON DELETE CASCADE,
  nguoi_gui_id uuid NOT NULL REFERENCES nguoi_dung(id),
  noi_dung varchar(2000) NOT NULL, tao_luc timestamptz NOT NULL DEFAULT now(), doc_luc timestamptz
);
CREATE INDEX ix_tin_nhan ON tin_nhan_tu_van (tu_van_id, tao_luc);

-- 4. Người thân nhận báo khi bỏ nhiều liều
CREATE TABLE nguoi_than (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nguoi_dung_id uuid NOT NULL REFERENCES nguoi_dung(id) ON DELETE CASCADE,
  ho_ten varchar(100) NOT NULL, email varchar(255) NOT NULL,
  trang_thai varchar(12) NOT NULL DEFAULT 'CHO_XAC_NHAN' CHECK (trang_thai IN ('CHO_XAC_NHAN','DA_XAC_NHAN','DA_HUY')),
  token_xac_nhan_hash char(64) UNIQUE, token_het_han timestamptz, token_huy_hash char(64) NOT NULL UNIQUE
);
CREATE UNIQUE INDEX uq_nguoi_than ON nguoi_than (nguoi_dung_id, lower(email)) WHERE trang_thai <> 'DA_HUY';

-- 5. Bác sĩ: lời mời, phản ánh, lời dặn
ALTER TABLE chia_se_bac_si
  ADD trang_thai varchar(10) NOT NULL DEFAULT 'CHO' CHECK (trang_thai IN ('CHO','DA_NHAN','DA_RUT')),
  ADD CHECK ((trang_thai = 'DA_RUT') = (rut_luc IS NOT NULL));
CREATE TABLE phan_anh_thuoc (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nguoi_dung_id uuid NOT NULL REFERENCES nguoi_dung(id) ON DELETE CASCADE,
  dong_don_id uuid REFERENCES dong_don_thuoc(id),
  noi_dung varchar(1000) NOT NULL, co_dau_hieu_nang boolean NOT NULL,
  bac_si_id uuid REFERENCES nguoi_dung(id), tra_loi varchar(1000), tra_loi_luc timestamptz,
  tao_luc timestamptz NOT NULL DEFAULT now(),
  CHECK (tra_loi IS NULL OR (bac_si_id IS NOT NULL AND tra_loi_luc IS NOT NULL))
);
CREATE TABLE loi_dan (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nguoi_dung_id uuid NOT NULL REFERENCES nguoi_dung(id) ON DELETE CASCADE,
  bac_si_id uuid NOT NULL REFERENCES nguoi_dung(id),
  noi_dung varchar(1000) NOT NULL, ngay_tai_kham date, tao_luc timestamptz NOT NULL DEFAULT now()
);

-- 6. Thẻ khẩn cấp: mặc định tắt, người dùng chọn mục được hiện
CREATE TABLE the_khan_cap (
  nguoi_dung_id uuid PRIMARY KEY REFERENCES nguoi_dung(id) ON DELETE CASCADE,
  token_hash char(64) UNIQUE, dang_bat boolean NOT NULL DEFAULT false,
  nhom_mau varchar(5), lien_he_ten varchar(100), lien_he_sdt varchar(20),
  hien_di_ung boolean NOT NULL DEFAULT false, hien_benh_nen boolean NOT NULL DEFAULT false,
  hien_thuoc boolean NOT NULL DEFAULT false,
  CHECK (NOT dang_bat OR token_hash IS NOT NULL)
);
ALTER TABLE hoat_chat ADD ten_quoc_te varchar(150);      -- danh sách thuốc song ngữ

-- 7. Mô hình AI và cấu hình
CREATE TABLE mo_hinh_ai (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loai varchar(3) NOT NULL CHECK (loai IN ('AI1','AI2','AI3')),
  phien_ban varchar(40) NOT NULL, chi_so jsonb NOT NULL DEFAULT '{}',
  dang_dung boolean NOT NULL DEFAULT false, UNIQUE (loai, phien_ban)
);
CREATE UNIQUE INDEX uq_mo_hinh_dang_dung ON mo_hinh_ai (loai) WHERE dang_dung;
CREATE TABLE cau_hinh (khoa varchar(60) PRIMARY KEY, gia_tri varchar(100) NOT NULL, mo_ta varchar(255) NOT NULL);
INSERT INTO cau_hinh VALUES
 ('ai1.nguong_tin_cay','0.85','Dưới ngưỡng thì gắn nhãn Cần kiểm tra'),
 ('ai2.nguong_khop','0.60','Điểm tối thiểu để tự khớp tên thuốc'),
 ('ai2.cach_biet','0.08','Khoảng cách tối thiểu với tên thứ hai'),
 ('ai3.nguong_trung_binh','0.30','Từ ngưỡng này nhắc thêm một lần'),
 ('ai3.nguong_cao','0.60','Từ ngưỡng này nhắc trước, đúng giờ và sau'),
 ('ai3.so_lieu_toi_thieu','14','Ít hơn thì chưa dùng mô hình'),
 ('nhac.bo_lo_sau_phut','120','Quá thời gian này thì tính bỏ lỡ'),
 ('nhac.bao_nguoi_than_sau_lieu','3','Số liều bỏ liên tiếp để báo người thân'),
 ('nhac.sap_het_truoc_ngay','3','Báo sắp hết thuốc');

-- 8. Thông báo: thêm loại và người nhận là người thân
ALTER TABLE thong_bao DROP CONSTRAINT thong_bao_loai_check;
ALTER TABLE thong_bao
  ADD nguoi_than_id uuid REFERENCES nguoi_than(id) ON DELETE CASCADE,
  ADD CONSTRAINT thong_bao_loai_check CHECK (loai IN ('NHAC_UONG','KET_QUA_DUYET','DON_DAT','SAP_HET',
    'HET_HAN','TAI_KHOAN','TU_VAN','TAI_KHAM','LOI_DAN','MOI_NGUOI_THAN','BAO_NGUOI_THAN')),
  ADD CHECK ((loai IN ('MOI_NGUOI_THAN','BAO_NGUOI_THAN')) = (nguoi_than_id IS NOT NULL));

-- 9. L2: phiếu tư vấn không được chứa thuốc kê đơn
CREATE FUNCTION fn_kiem_phieu() RETURNS trigger AS $$
BEGIN
  PERFORM 1 FROM don_thuoc d JOIN thuoc t ON t.id = NEW.thuoc_id
   WHERE d.id = NEW.don_thuoc_id AND d.loai = 'PHIEU_DUOC_SI' AND t.ke_don;
  IF FOUND THEN RAISE EXCEPTION 'L2: phieu tu van khong duoc chua thuoc ke don'; END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
CREATE TRIGGER trg_kiem_phieu BEFORE INSERT OR UPDATE OF thuoc_id, don_thuoc_id ON dong_don_thuoc
  FOR EACH ROW EXECUTE FUNCTION fn_kiem_phieu();
