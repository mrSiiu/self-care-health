CREATE TABLE dia_chi_giao_hang (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nguoi_dung_id uuid NOT NULL REFERENCES nguoi_dung(id) ON DELETE CASCADE,
  nguoi_nhan varchar(100) NOT NULL,
  dien_thoai varchar(24) NOT NULL,
  dia_chi varchar(255) NOT NULL
);

CREATE INDEX ix_dia_chi_giao_hang_chu
  ON dia_chi_giao_hang (nguoi_dung_id, id);

CREATE TABLE lich_tai_kham_ca_nhan (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nguoi_dung_id uuid NOT NULL REFERENCES nguoi_dung(id) ON DELETE CASCADE,
  noi_kham varchar(150) NOT NULL,
  ghi_chu varchar(255),
  ngay_kham date NOT NULL
);

CREATE INDEX ix_lich_tai_kham_ca_nhan_chu
  ON lich_tai_kham_ca_nhan (nguoi_dung_id, ngay_kham, id);
