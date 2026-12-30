CREATE TABLE don_vi_ban (
  thuoc_id uuid NOT NULL REFERENCES thuoc(id),
  ma varchar(20) NOT NULL CHECK (ma ~ '^[A-Z][A-Z0-9_]*$'),
  ten varchar(60) NOT NULL,
  he_so int NOT NULL CHECK (he_so > 0),
  gia numeric(12,0) NOT NULL CHECK (gia >= 0),
  PRIMARY KEY (thuoc_id, ma)
);

ALTER TABLE dat_thuoc ADD phien_ban_yeu_cau int CHECK (phien_ban_yeu_cau >= 0);
ALTER TABLE dong_dat_thuoc
  ADD ma_don_vi varchar(20),
  ADD he_so int NOT NULL DEFAULT 1 CHECK (he_so > 0),
  ADD so_luong_ban int CHECK (so_luong_ban > 0),
  ADD CHECK (
    (ma_don_vi IS NULL AND he_so = 1 AND so_luong_ban IS NULL)
    OR (ma_don_vi IS NOT NULL AND so_luong_ban IS NOT NULL AND so_luong = so_luong_ban::bigint * he_so)
  );

CREATE TABLE dong_gio_thuoc (
  nguoi_dung_id uuid NOT NULL REFERENCES nguoi_dung(id),
  nha_thuoc_id uuid NOT NULL REFERENCES nha_thuoc(id),
  dong_don_id uuid NOT NULL REFERENCES dong_don_thuoc(id),
  phien_ban_duyet int NOT NULL CHECK (phien_ban_duyet >= 0),
  cach_nhan varchar(15) NOT NULL CHECK (cach_nhan IN ('TAI_QUAY','GIAO_HANG')),
  thanh_toan varchar(15) NOT NULL CHECK (thanh_toan IN ('TAI_QUAY','ONLINE')),
  ma_don_vi varchar(20),
  so_luong int NOT NULL CHECK (so_luong > 0),
  PRIMARY KEY (nguoi_dung_id, dong_don_id)
);

CREATE TABLE su_kien_mua_thuoc (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loai varchar(40) NOT NULL,
  doi_tuong_id uuid NOT NULL,
  phien_ban int NOT NULL,
  tao_luc timestamptz NOT NULL DEFAULT now(),
  xu_ly_luc timestamptz,
  UNIQUE (loai, doi_tuong_id, phien_ban)
);
CREATE INDEX ix_su_kien_mua_thuoc_cho ON su_kien_mua_thuoc (tao_luc, id) WHERE xu_ly_luc IS NULL;

CREATE TABLE de_xuat_giu_thuoc (
  don_thuoc_id uuid NOT NULL REFERENCES don_thuoc(id),
  phien_ban_duyet int NOT NULL,
  PRIMARY KEY (don_thuoc_id, phien_ban_duyet)
);

-- The transition and its event commit together, including writes by existing clients.
CREATE FUNCTION fn_su_kien_xet_duyet() RETURNS trigger AS $$
BEGIN
  INSERT INTO su_kien_mua_thuoc(loai, doi_tuong_id, phien_ban) VALUES (
    CASE
      WHEN NEW.trang_thai = 'CHO_DUYET' THEN 'PrescriptionSubmitted'
      WHEN OLD.trang_thai = 'DA_DUYET' THEN 'PrescriptionRevoked'
      ELSE 'PrescriptionReviewed'
    END,
    NEW.id, NEW.version
  ) ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$ LANGUAGE plpgsql;

CREATE TRIGGER trg_su_kien_xet_duyet AFTER UPDATE ON don_thuoc FOR EACH ROW
  WHEN (OLD.trang_thai IS DISTINCT FROM NEW.trang_thai AND
        NEW.trang_thai IN ('CHO_DUYET','DA_DUYET','TU_CHOI','KHUYEN_DI_KHAM'))
  EXECUTE FUNCTION fn_su_kien_xet_duyet();

INSERT INTO su_kien_mua_thuoc(loai, doi_tuong_id, phien_ban)
SELECT 'PrescriptionReviewed', id, version FROM don_thuoc WHERE trang_thai = 'DA_DUYET';
