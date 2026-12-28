ALTER TABLE dat_thuoc ADD tong_tien_yeu_cau numeric(12,0) CHECK (tong_tien_yeu_cau >= 0);

CREATE FUNCTION fn_kiem_dong_gio_thuoc() RETURNS trigger AS $$
DECLARE
  item record;
  factor int := 1;
  used bigint;
BEGIN
  SELECT d.nguoi_dung_id AS owner_id, d.version, d.trang_thai, l.so_luong_duyet, t.id AS medicine_id, t.ke_don
    INTO item
  FROM dong_don_thuoc l JOIN don_thuoc d ON d.id = l.don_thuoc_id
  JOIN thuoc t ON t.id = l.thuoc_id
  WHERE l.id = NEW.dong_don_id FOR SHARE OF d, t;
  IF NOT FOUND OR item.owner_id <> NEW.nguoi_dung_id OR item.version <> NEW.phien_ban_duyet
      OR item.trang_thai <> 'DA_DUYET' OR item.ke_don THEN
    RAISE EXCEPTION 'L1: dong gio OTC can phieu duyet con hieu luc cua chu gio';
  END IF;
  IF NEW.ma_don_vi IS NOT NULL THEN
    SELECT he_so INTO factor FROM don_vi_ban
    WHERE thuoc_id = item.medicine_id AND ma = NEW.ma_don_vi FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'L1: quy cach khong thuoc thuoc duoc duyet';
    END IF;
  END IF;
  SELECT coalesce(sum(l.so_luong), 0) INTO used FROM dong_dat_thuoc l
  JOIN dat_thuoc o ON o.id = l.dat_thuoc_id WHERE l.dong_don_id = NEW.dong_don_id AND o.trang_thai <> 'DA_HUY';
  IF NEW.so_luong::bigint * factor + used > item.so_luong_duyet THEN
    RAISE EXCEPTION 'L1: dong gio vuot so luong duoc duyet';
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;

CREATE TRIGGER trg_kiem_dong_gio_thuoc BEFORE INSERT OR UPDATE ON dong_gio_thuoc
  FOR EACH ROW EXECUTE FUNCTION fn_kiem_dong_gio_thuoc();
