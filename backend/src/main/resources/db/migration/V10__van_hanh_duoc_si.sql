CREATE TABLE quyen_chi_nhanh (
  nhan_vien_id uuid NOT NULL REFERENCES nguoi_dung(id),
  nha_thuoc_id uuid NOT NULL REFERENCES nha_thuoc(id),
  quyen varchar(12) NOT NULL CHECK (quyen IN ('LOOKUP','ASSIST','COUNTER','TRANSFER','INVOICE')),
  PRIMARY KEY (nhan_vien_id, nha_thuoc_id, quyen)
);

CREATE TABLE lien_he_da_xac_minh (
  nguoi_dung_id uuid PRIMARY KEY REFERENCES nguoi_dung(id),
  dien_thoai varchar(16) NOT NULL UNIQUE CHECK (dien_thoai ~ '^[+][1-9][0-9]{7,14}$'),
  admin_id uuid NOT NULL REFERENCES nguoi_dung(id),
  xac_minh_luc timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE dong_y_ho_tro_chi_nhanh (
  nguoi_dung_id uuid NOT NULL REFERENCES nguoi_dung(id),
  nha_thuoc_id uuid NOT NULL REFERENCES nha_thuoc(id),
  PRIMARY KEY (nguoi_dung_id, nha_thuoc_id)
);

CREATE TABLE thu_tien_dat_thuoc (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dat_thuoc_id uuid NOT NULL UNIQUE REFERENCES dat_thuoc(id),
  nha_thuoc_id uuid NOT NULL REFERENCES nha_thuoc(id),
  nhan_vien_id uuid NOT NULL REFERENCES nguoi_dung(id),
  tien_mat numeric(12,0) NOT NULL CHECK (tien_mat >= 0),
  chuyen_khoan numeric(12,0) NOT NULL CHECK (chuyen_khoan >= 0),
  tham_chieu_chuyen_khoan varchar(80),
  thu_luc timestamptz NOT NULL DEFAULT now(),
  CHECK ((chuyen_khoan > 0) = (tham_chieu_chuyen_khoan IS NOT NULL)),
  UNIQUE (nha_thuoc_id, tham_chieu_chuyen_khoan)
);
CREATE INDEX ix_thu_tien_ca ON thu_tien_dat_thuoc(nha_thuoc_id, thu_luc, id);

CREATE TABLE chuyen_lo_noi_bo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  noi_xuat_id uuid NOT NULL REFERENCES nha_thuoc(id),
  noi_nhan_id uuid NOT NULL REFERENCES nha_thuoc(id),
  lo_nguon_id uuid NOT NULL REFERENCES ton_kho(id),
  nguoi_tao_id uuid NOT NULL REFERENCES nguoi_dung(id),
  so_luong int NOT NULL CHECK (so_luong > 0),
  khoa_chong_trung uuid NOT NULL,
  trang_thai varchar(12) NOT NULL DEFAULT 'DRAFT'
    CHECK (trang_thai IN ('DRAFT','IN_TRANSIT','RECEIVED','CANCELLED')),
  tao_luc timestamptz NOT NULL DEFAULT now(),
  xuat_luc timestamptz,
  nhan_luc timestamptz,
  nguoi_xuat_id uuid REFERENCES nguoi_dung(id),
  nguoi_nhan_id uuid REFERENCES nguoi_dung(id),
  CHECK (noi_xuat_id <> noi_nhan_id),
  CHECK ((trang_thai IN ('IN_TRANSIT','RECEIVED')) = (xuat_luc IS NOT NULL AND nguoi_xuat_id IS NOT NULL)),
  CHECK ((trang_thai = 'RECEIVED') = (nhan_luc IS NOT NULL AND nguoi_nhan_id IS NOT NULL)),
  UNIQUE (nguoi_tao_id, khoa_chong_trung)
);

CREATE TABLE de_xuat_dat_ho (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nguoi_dung_id uuid NOT NULL REFERENCES nguoi_dung(id),
  duoc_si_id uuid NOT NULL REFERENCES nguoi_dung(id),
  nha_thuoc_id uuid NOT NULL REFERENCES nha_thuoc(id),
  don_thuoc_id uuid NOT NULL REFERENCES don_thuoc(id),
  phien_ban_duyet int NOT NULL CHECK (phien_ban_duyet >= 0),
  tong_bao_gia numeric(12,0) NOT NULL CHECK (tong_bao_gia >= 0),
  chi_tai_quay boolean NOT NULL,
  khoa_chong_trung uuid NOT NULL,
  khoa_checkout uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  dat_thuoc_id uuid UNIQUE REFERENCES dat_thuoc(id),
  tao_luc timestamptz NOT NULL DEFAULT now(),
  UNIQUE (duoc_si_id, khoa_chong_trung)
);
CREATE INDEX ix_dat_ho_khach ON de_xuat_dat_ho(nguoi_dung_id, tao_luc DESC, id);

CREATE TABLE dong_de_xuat_dat_ho (
  de_xuat_id uuid NOT NULL REFERENCES de_xuat_dat_ho(id),
  dong_don_id uuid NOT NULL REFERENCES dong_don_thuoc(id),
  so_luong int NOT NULL CHECK (so_luong > 0),
  ma_don_vi varchar(20),
  PRIMARY KEY (de_xuat_id, dong_don_id)
);

CREATE TABLE hoa_don_dien_tu (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dat_thuoc_id uuid NOT NULL UNIQUE REFERENCES dat_thuoc(id),
  nha_thuoc_id uuid NOT NULL REFERENCES nha_thuoc(id),
  nguoi_yeu_cau_id uuid NOT NULL REFERENCES nguoi_dung(id),
  trang_thai varchar(12) NOT NULL DEFAULT 'PENDING' CHECK (trang_thai IN ('PENDING','ISSUING','RETRYABLE','ISSUED')),
  thu_den timestamptz,
  ma_lan_thu uuid,
  du_lieu jsonb NOT NULL,
  so_hoa_don varchar(80),
  pdf bytea,
  tao_luc timestamptz NOT NULL DEFAULT now(),
  phat_hanh_luc timestamptz,
  CHECK ((trang_thai = 'ISSUING') = (thu_den IS NOT NULL AND ma_lan_thu IS NOT NULL)),
  CHECK ((trang_thai = 'ISSUED') = (so_hoa_don IS NOT NULL AND pdf IS NOT NULL AND phat_hanh_luc IS NOT NULL)),
  CHECK (pdf IS NULL OR octet_length(pdf) BETWEEN 5 AND 1048576)
);
