-- V2: phần còn thiếu để chạy đủ 11 màn hình đợt 1. Chạy sau V1, không sửa V1.

-- 1. Phiên đăng nhập (chỉ lưu SHA-256 của token)
CREATE TABLE refresh_token (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nguoi_dung_id uuid NOT NULL REFERENCES nguoi_dung(id) ON DELETE CASCADE,
  token_hash char(64) NOT NULL UNIQUE,
  het_han_luc timestamptz NOT NULL, thu_hoi_luc timestamptz
);

-- 2. Dị ứng theo hoạt chất, để so được bằng luật (cột di_ung ở V1 chỉ là ghi chú)
CREATE TABLE di_ung_hoat_chat (
  nguoi_dung_id uuid REFERENCES nguoi_dung(id) ON DELETE CASCADE,
  hoat_chat_id uuid REFERENCES hoat_chat(id),
  ghi_chu varchar(255), PRIMARY KEY (nguoi_dung_id, hoat_chat_id)
);

-- 3. Tủ thuốc
CREATE TABLE tu_thuoc (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nguoi_dung_id uuid NOT NULL REFERENCES nguoi_dung(id) ON DELETE CASCADE,
  thuoc_id uuid NOT NULL REFERENCES thuoc(id),
  dong_don_id uuid REFERENCES dong_don_thuoc(id),       -- NULL: người dùng tự ghi thuốc đang có
  so_luong_con numeric(8,2) NOT NULL CHECK (so_luong_con >= 0),
  han_dung date,
  trang_thai varchar(10) NOT NULL DEFAULT 'DANG_DUNG'
    CHECK (trang_thai IN ('DANG_DUNG','DU_TRU','DA_HET'))
);
CREATE INDEX ix_tu_thuoc_dang_dung ON tu_thuoc (nguoi_dung_id) WHERE trang_thai = 'DANG_DUNG';

-- 4. Thuốc lấy từ lô nào, để hủy đơn thì hoàn đúng lô
CREATE TABLE xuat_lo (
  dat_thuoc_id uuid NOT NULL, dong_don_id uuid NOT NULL,
  ton_kho_id uuid NOT NULL REFERENCES ton_kho(id),
  so_luong int NOT NULL CHECK (so_luong > 0), hoan_luc timestamptz,
  PRIMARY KEY (dat_thuoc_id, dong_don_id, ton_kho_id),
  FOREIGN KEY (dat_thuoc_id, dong_don_id) REFERENCES dong_dat_thuoc (dat_thuoc_id, dong_don_id) ON DELETE CASCADE
);

-- 5. Email chờ gửi, chống gửi trùng
CREATE TABLE thong_bao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nguoi_dung_id uuid NOT NULL REFERENCES nguoi_dung(id) ON DELETE CASCADE,
  loai varchar(20) NOT NULL
    CHECK (loai IN ('NHAC_UONG','KET_QUA_DUYET','DON_DAT','SAP_HET','HET_HAN')),
  noi_dung jsonb NOT NULL DEFAULT '{}',
  khoa_chong_trung varchar(150) NOT NULL UNIQUE,
  gui_luc timestamptz NOT NULL,
  trang_thai varchar(10) NOT NULL DEFAULT 'CHO' CHECK (trang_thai IN ('CHO','DA_GUI','LOI','HUY')),
  so_lan_thu smallint NOT NULL DEFAULT 0
);
CREATE INDEX ix_thong_bao_cho ON thong_bao (gui_luc) WHERE trang_thai = 'CHO';

-- 6. Cột còn thiếu
ALTER TABLE dong_don_thuoc
  ADD da_xac_nhan boolean NOT NULL DEFAULT false,       -- xác nhận riêng từng dòng
  ADD cach_dung_goc varchar(500),                       -- nguyên văn trên đơn
  ADD khung_chu jsonb;                                  -- toạ độ để tô sáng trên ảnh
ALTER TABLE don_thuoc
  ADD nguoi_nhan_duyet_id uuid REFERENCES nguoi_dung(id), -- khoá đơn khi dược sĩ đang xem
  ADD nhan_duyet_den timestamptz,
  ADD CHECK ((nguoi_nhan_duyet_id IS NULL) = (nhan_duyet_den IS NULL));
ALTER TABLE dat_thuoc
  ADD khoa_chong_trung uuid,                            -- bấm đặt hai lần chỉ tạo một đơn
  ADD tong_tien numeric(12,0) CHECK (tong_tien >= 0),
  ADD UNIQUE (nguoi_dung_id, khoa_chong_trung);
ALTER TABLE dong_dat_thuoc ADD don_gia numeric(12,0) CHECK (don_gia >= 0); -- giá lúc đặt

-- 7. L4: chưa xác nhận kết quả AI thì không tạo được lịch uống
CREATE FUNCTION fn_kiem_lich_uong() RETURNS trigger AS $$
BEGIN
  PERFORM 1 FROM dong_don_thuoc dd JOIN don_thuoc d ON d.id = dd.don_thuoc_id
   WHERE dd.id = NEW.dong_don_id AND dd.da_xac_nhan AND d.xac_nhan_luc IS NOT NULL
     AND d.trang_thai NOT IN ('TU_CHOI','KHUYEN_DI_KHAM');
  IF NOT FOUND THEN RAISE EXCEPTION 'L4: dong don chua duoc xac nhan'; END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
CREATE TRIGGER trg_kiem_lich_uong BEFORE INSERT OR UPDATE OF dong_don_id ON lich_uong
  FOR EACH ROW EXECUTE FUNCTION fn_kiem_lich_uong();
