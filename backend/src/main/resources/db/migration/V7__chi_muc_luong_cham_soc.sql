-- Read models and account operations introduced by the care and administration APIs.
CREATE INDEX ix_don_thuoc_chu_ho_so ON don_thuoc (nguoi_dung_id, tao_luc DESC, id);
CREATE INDEX ix_dat_thuoc_nguoi_dat ON dat_thuoc (nguoi_dung_id, tao_luc DESC, id);
CREATE INDEX ix_tu_van_nguoi_dung ON tu_van (nguoi_dung_id, tao_luc DESC, id);
CREATE INDEX ix_chia_se_bac_si_da_nhan ON chia_se_bac_si (bac_si_id, nguoi_dung_id)
  WHERE trang_thai = 'DA_NHAN';
CREATE INDEX ix_refresh_token_nguoi_dung_dang_mo ON refresh_token (nguoi_dung_id) WHERE thu_hoi_luc IS NULL;
