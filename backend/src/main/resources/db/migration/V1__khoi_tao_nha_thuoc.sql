CREATE TABLE nguoi_dung (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email varchar(255) NOT NULL, mat_khau_bam varchar(100) NOT NULL, ho_ten varchar(100) NOT NULL,
  vai_tro varchar(15) NOT NULL DEFAULT 'NGUOI_DUNG'
    CHECK (vai_tro IN ('NGUOI_DUNG','DUOC_SI','BAC_SI','ADMIN')),
  da_xac_minh boolean NOT NULL DEFAULT false,          -- chứng chỉ của dược sĩ, bác sĩ
  di_ung text, benh_nen text
);
CREATE UNIQUE INDEX uq_nguoi_dung_email ON nguoi_dung (lower(email));

CREATE TABLE hoat_chat (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), ten varchar(150) NOT NULL UNIQUE
);
CREATE TABLE thuoc (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ten varchar(200) NOT NULL, slug varchar(220) NOT NULL UNIQUE,
  so_dang_ky varchar(30), dang_bao_che varchar(60), quy_cach varchar(100),
  ke_don boolean NOT NULL, gia numeric(12,0) CHECK (gia >= 0), anh_key varchar(255)
);
CREATE TABLE thuoc_hoat_chat (
  thuoc_id uuid REFERENCES thuoc(id) ON DELETE CASCADE,
  hoat_chat_id uuid REFERENCES hoat_chat(id),
  ham_luong varchar(40), PRIMARY KEY (thuoc_id, hoat_chat_id)
);
CREATE TABLE nha_thuoc (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ten varchar(150) NOT NULL, dia_chi varchar(255) NOT NULL, gio_mo_cua varchar(60)
);
CREATE TABLE ton_kho (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nha_thuoc_id uuid NOT NULL REFERENCES nha_thuoc(id), thuoc_id uuid NOT NULL REFERENCES thuoc(id),
  so_lo varchar(40) NOT NULL, han_dung date NOT NULL, so_luong int NOT NULL CHECK (so_luong >= 0),
  UNIQUE (nha_thuoc_id, thuoc_id, so_lo)
);

-- Dùng chung cho đơn bác sĩ và phiếu tư vấn của dược sĩ
CREATE TABLE don_thuoc (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nguoi_dung_id uuid NOT NULL REFERENCES nguoi_dung(id),
  loai varchar(15) NOT NULL CHECK (loai IN ('DON_BAC_SI','PHIEU_DUOC_SI')),
  trang_thai varchar(15) NOT NULL DEFAULT 'DANG_DOC' CHECK (trang_thai IN
    ('DANG_DOC','CHO_XAC_NHAN','CHO_DUYET','DA_DUYET','TU_CHOI','KHUYEN_DI_KHAM')),
  ma_don_quoc_gia varchar(14) CHECK (ma_don_quoc_gia ~* '^[0-9a-z]{12}-[nhc]$'),
  ngay_ke date, anh_key varchar(255), phien_ban_mo_hinh varchar(40),
  xac_nhan_luc timestamptz, duoc_si_id uuid REFERENCES nguoi_dung(id),
  duyet_luc timestamptz, ly_do varchar(500),
  tao_luc timestamptz NOT NULL DEFAULT now(), version int NOT NULL DEFAULT 0,
  CHECK (trang_thai IN ('DANG_DOC','CHO_XAC_NHAN') OR xac_nhan_luc IS NOT NULL),          -- L4
  CHECK (trang_thai NOT IN ('DA_DUYET','TU_CHOI','KHUYEN_DI_KHAM') OR duoc_si_id IS NOT NULL),
  CHECK (trang_thai NOT IN ('TU_CHOI','KHUYEN_DI_KHAM') OR ly_do IS NOT NULL),
  CHECK (loai <> 'DON_BAC_SI' OR trang_thai <> 'DA_DUYET' OR ngay_ke IS NOT NULL)
);
CREATE INDEX ix_don_cho_duyet ON don_thuoc (tao_luc) WHERE trang_thai = 'CHO_DUYET';

CREATE TABLE dong_don_thuoc (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  don_thuoc_id uuid NOT NULL REFERENCES don_thuoc(id) ON DELETE CASCADE,
  thu_tu smallint NOT NULL,
  ten_ai_doc varchar(255), tin_cay numeric(4,3) CHECK (tin_cay BETWEEN 0 AND 1),
  thuoc_id uuid REFERENCES thuoc(id),                    -- NULL: chưa khớp, chờ dược sĩ
  so_luong_ke int CHECK (so_luong_ke > 0),
  so_luong_duyet int NOT NULL DEFAULT 0 CHECK (so_luong_duyet >= 0),
  lieu_moi_lan varchar(60), so_lan_ngay smallint, so_ngay smallint, an_uong varchar(20),
  da_sua boolean NOT NULL DEFAULT false,                 -- người dùng hoặc dược sĩ đã sửa AI
  UNIQUE (don_thuoc_id, thu_tu),
  CHECK (so_luong_duyet = 0 OR thuoc_id IS NOT NULL),
  CHECK (so_luong_ke IS NULL OR so_luong_duyet <= so_luong_ke)
);

CREATE TABLE dat_thuoc (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nguoi_dung_id uuid NOT NULL REFERENCES nguoi_dung(id),
  don_thuoc_id uuid NOT NULL REFERENCES don_thuoc(id),   -- L1: không có đơn thì không tạo được
  nha_thuoc_id uuid NOT NULL REFERENCES nha_thuoc(id),
  cach_nhan varchar(15) NOT NULL CHECK (cach_nhan IN ('TAI_QUAY','GIAO_HANG')),
  thanh_toan varchar(15) NOT NULL CHECK (thanh_toan IN ('TAI_QUAY','ONLINE')),
  dia_chi_giao varchar(255),
  trang_thai varchar(15) NOT NULL DEFAULT 'MOI' CHECK (trang_thai IN
    ('MOI','DANG_CHUAN_BI','SAN_SANG','DANG_GIAO','HOAN_TAT','DA_HUY')),
  tao_luc timestamptz NOT NULL DEFAULT now(),
  CHECK (cach_nhan <> 'GIAO_HANG' OR dia_chi_giao IS NOT NULL)
);
CREATE TABLE dong_dat_thuoc (
  dat_thuoc_id uuid REFERENCES dat_thuoc(id) ON DELETE CASCADE,
  dong_don_id uuid REFERENCES dong_don_thuoc(id),
  so_luong int NOT NULL CHECK (so_luong > 0),
  PRIMARY KEY (dat_thuoc_id, dong_don_id)
);

-- Lớp chặn cuối cho L1 và L2
CREATE FUNCTION fn_kiem_dong_dat() RETURNS trigger AS $$
DECLARE r record; da_dat int;
BEGIN
  SELECT dd.so_luong_duyet, dd.don_thuoc_id, d.trang_thai, d.loai, d.ngay_ke, d.nguoi_dung_id, t.ke_don
    INTO r FROM dong_don_thuoc dd JOIN don_thuoc d ON d.id = dd.don_thuoc_id
    JOIN thuoc t ON t.id = dd.thuoc_id WHERE dd.id = NEW.dong_don_id FOR UPDATE OF dd;
  IF NOT FOUND OR r.trang_thai <> 'DA_DUYET' THEN RAISE EXCEPTION 'L1: don chua duoc duyet'; END IF;
  PERFORM 1 FROM dat_thuoc o WHERE o.id = NEW.dat_thuoc_id
     AND o.don_thuoc_id = r.don_thuoc_id AND o.nguoi_dung_id = r.nguoi_dung_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'L1: don khong khop don dat'; END IF;
  IF r.ke_don THEN
    IF r.loai <> 'DON_BAC_SI' THEN RAISE EXCEPTION 'L2: thuoc ke don can don bac si'; END IF;
    IF (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date > r.ngay_ke + 5 THEN
      RAISE EXCEPTION 'L2: don het han'; END IF;
    PERFORM 1 FROM dat_thuoc o WHERE o.id = NEW.dat_thuoc_id
       AND o.cach_nhan = 'TAI_QUAY' AND o.thanh_toan = 'TAI_QUAY';
    IF NOT FOUND THEN RAISE EXCEPTION 'L2: thuoc ke don chi nhan va tra tien tai quay'; END IF;
  END IF;
  SELECT coalesce(sum(x.so_luong),0) INTO da_dat FROM dong_dat_thuoc x
    JOIN dat_thuoc o ON o.id = x.dat_thuoc_id
   WHERE x.dong_don_id = NEW.dong_don_id AND o.trang_thai <> 'DA_HUY'
     AND x.dat_thuoc_id <> NEW.dat_thuoc_id;
  IF da_dat + NEW.so_luong > r.so_luong_duyet THEN RAISE EXCEPTION 'L1: vuot so luong da duyet'; END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
CREATE TRIGGER trg_kiem_dong_dat BEFORE INSERT OR UPDATE ON dong_dat_thuoc
  FOR EACH ROW EXECUTE FUNCTION fn_kiem_dong_dat();

-- Không cho đổi cách nhận sau khi tạo (tránh lách L2)
CREATE FUNCTION fn_khoa_cach_nhan() RETURNS trigger AS $$
BEGIN RAISE EXCEPTION 'L2: huy don dat va tao lai de doi cach nhan'; END $$ LANGUAGE plpgsql;
CREATE TRIGGER trg_khoa_cach_nhan BEFORE UPDATE ON dat_thuoc FOR EACH ROW
  WHEN ((OLD.cach_nhan, OLD.thanh_toan, OLD.don_thuoc_id) IS DISTINCT FROM
        (NEW.cach_nhan, NEW.thanh_toan, NEW.don_thuoc_id))
  EXECUTE FUNCTION fn_khoa_cach_nhan();

CREATE TABLE lich_uong (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dong_don_id uuid NOT NULL UNIQUE REFERENCES dong_don_thuoc(id),
  bat_dau date NOT NULL, so_ngay smallint NOT NULL CHECK (so_ngay BETWEEN 1 AND 90),
  gio_uong time[] NOT NULL CHECK (cardinality(gio_uong) BETWEEN 1 AND 6),
  mui_gio varchar(40) NOT NULL DEFAULT 'Asia/Ho_Chi_Minh'
);
CREATE TABLE lieu_uong (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lich_uong_id uuid NOT NULL REFERENCES lich_uong(id) ON DELETE CASCADE,
  du_kien_luc timestamptz NOT NULL,
  trang_thai varchar(10) NOT NULL DEFAULT 'CHO' CHECK (trang_thai IN ('CHO','DA_UONG','BO_LO')),
  ghi_nhan_luc timestamptz, xac_suat_quen numeric(4,3),
  UNIQUE (lich_uong_id, du_kien_luc)
);
CREATE INDEX ix_lieu_cho ON lieu_uong (du_kien_luc) WHERE trang_thai = 'CHO';

CREATE TABLE chia_se_bac_si (
  nguoi_dung_id uuid REFERENCES nguoi_dung(id), bac_si_id uuid REFERENCES nguoi_dung(id),
  dong_y_luc timestamptz NOT NULL DEFAULT now(), rut_luc timestamptz,
  PRIMARY KEY (nguoi_dung_id, bac_si_id)
);
CREATE TABLE nhat_ky_truy_cap (
  id bigserial PRIMARY KEY, nguoi_xem_id uuid NOT NULL, chu_ho_so_id uuid NOT NULL,
  hanh_dong varchar(40) NOT NULL, luc timestamptz NOT NULL DEFAULT now()
);
