-- V11: chỉ tạo lịch uống sau khi dược sĩ duyệt. Không thêm bảng, không sửa V1-V10.

-- 1. Chỗ lưu kết quả đọc đơn của AI và thời điểm đọc
ALTER TABLE don_thuoc
  ADD ket_qua_ai jsonb,
  ADD ai_doc_luc timestamptz;

-- 2. L4: đơn đã duyệt, dòng đã xác nhận và được duyệt số lượng lớn hơn 0 thì mới có lịch uống.
--    Khóa đơn khi kiểm tra, để không tạo lọt lịch lúc dược sĩ đang thu hồi.
CREATE OR REPLACE FUNCTION fn_kiem_lich_uong() RETURNS trigger AS $$
BEGIN
  PERFORM 1 FROM dong_don_thuoc dd JOIN don_thuoc d ON d.id = dd.don_thuoc_id
   WHERE dd.id = NEW.dong_don_id AND dd.da_xac_nhan AND dd.so_luong_duyet > 0
     AND d.trang_thai = 'DA_DUYET'
     FOR SHARE OF d;
  IF NOT FOUND THEN RAISE EXCEPTION 'L4: dong don chua duoc xac nhan va duyet'; END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
