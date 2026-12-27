package com.team.health;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;

import java.sql.SQLException;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.jdbc.core.JdbcTemplate;

/** Lớp chặn cuối cho L1, L2 ở trigger của V1, V4, V5. Mỗi test tự tạo dữ liệu riêng, đi đúng thứ tự nghiệp vụ. */
class LuatDonThuocTest extends CoSoDuLieuTest {
  private static final String HOM_NAY = "(now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date";

  @Autowired JdbcTemplate db;
  UUID nguoiDung;
  UUID duocSi;
  UUID nhaThuoc;
  UUID thuocThuong;
  UUID thuocKeDon;

  @BeforeEach
  void taoDuLieuNen() {
    nguoiDung = taoNguoiDung("NGUOI_DUNG");
    duocSi = taoNguoiDung("DUOC_SI");
    nhaThuoc = them("INSERT INTO nha_thuoc (ten, dia_chi) VALUES ('Nhà thuốc thử', 'Địa chỉ thử')");
    thuocThuong = taoThuoc(false);
    thuocKeDon = taoThuoc(true);
  }

  // ---- 4 trường hợp của V4 ----

  @Test
  @DisplayName("1. Đổi loại đơn sau khi tạo: bị chặn")
  void doiLoaiDon() {
    UUID donBacSi = taoDon("DON_BAC_SI");
    UUID phieu = taoDon("PHIEU_DUOC_SI");
    String loi = "L2: khong duoc doi loai hoac chu cua don";
    biChan(loi, "UPDATE don_thuoc SET loai = 'PHIEU_DUOC_SI' WHERE id = ?", donBacSi);
    biChan(loi, "UPDATE don_thuoc SET loai = 'DON_BAC_SI' WHERE id = ?", phieu);
  }

  @Test
  @DisplayName("2. Đổi thuốc sang kê đơn khi còn phiếu đang mở: bị chặn")
  void doiKeDonKhiConPhieuMo() {
    UUID phieu = taoDon("PHIEU_DUOC_SI");
    themDong(phieu, 1, thuocThuong);
    String loi = "L2: con phieu tu van dang mo";
    biChan(loi, "UPDATE thuoc SET ke_don = true WHERE id = ?", thuocThuong);
    guiDuyet(phieu);
    biChan(loi, "UPDATE thuoc SET ke_don = true WHERE id = ?", thuocThuong);
  }

  @Test
  @DisplayName("3. Đổi thuốc sang kê đơn khi còn đơn đặt chưa xong: bị chặn; đặt xong thì được")
  void doiKeDonKhiConDonDat() {
    UUID phieu = taoDon("PHIEU_DUOC_SI");
    UUID dong = themDong(phieu, 1, thuocThuong);
    duyet(phieu, dong, 2);
    UUID donDat = datThuoc(phieu, dong, 1, "GIAO_HANG", "ONLINE");
    biChan("L2: con don dat chua xong", "UPDATE thuoc SET ke_don = true WHERE id = ?", thuocThuong);

    db.update("UPDATE dat_thuoc SET trang_thai = 'HOAN_TAT' WHERE id = ?", donDat);
    assertThat(db.update("UPDATE thuoc SET ke_don = true WHERE id = ?", thuocThuong)).isEqualTo(1);
  }

  @Test
  @DisplayName("4. Đổi thuốc hoặc số lượng trong đơn đã duyệt: bị chặn")
  void doiThuocTrongDonDaDuyet() {
    UUID don = taoDon("DON_BAC_SI");
    UUID dong = themDong(don, 1, thuocKeDon);
    duyet(don, dong, 2);
    String loi = "L1: don da duyet, khong duoc sua hoac xoa dong thuoc";
    biChan(loi, "UPDATE dong_don_thuoc SET thuoc_id = ? WHERE id = ?", thuocThuong, dong);
    biChan(loi, "UPDATE dong_don_thuoc SET so_luong_duyet = 5 WHERE id = ?", dong);
    assertThat(db.queryForObject("SELECT thuoc_id FROM dong_don_thuoc WHERE id = ?", UUID.class, dong))
        .isEqualTo(thuocKeDon);
  }

  // ---- 5 trường hợp của V5 ----

  @Test
  @DisplayName("5. Thêm dòng vào đơn đã duyệt: bị chặn")
  void themDongVaoDonDaDuyet() {
    UUID don = donBacSiDaDuyet();
    biChan("L1: don da duyet, khong duoc them dong thuoc",
        "INSERT INTO dong_don_thuoc (don_thuoc_id, thu_tu, thuoc_id, so_luong_duyet) VALUES (?, 2, ?, 1)",
        don, thuocThuong);
    assertThat(soDong(don)).isEqualTo(1);
  }

  @Test
  @DisplayName("6. Xóa dòng của đơn đã duyệt: bị chặn")
  void xoaDongCuaDonDaDuyet() {
    UUID don = donBacSiDaDuyet();
    biChan("L1: don da duyet, khong duoc sua hoac xoa dong thuoc",
        "DELETE FROM dong_don_thuoc WHERE don_thuoc_id = ?", don);
    assertThat(soDong(don)).isEqualTo(1);
  }

  @Test
  @DisplayName("7. Mở lại đơn đã duyệt: bị chặn")
  void moLaiDonDaDuyet() {
    UUID don = donBacSiDaDuyet();
    for (String trangThai : new String[] {"DANG_DOC", "CHO_XAC_NHAN", "CHO_DUYET"}) {
      biChan("L1: khong duoc chuyen don tu DA_DUYET sang " + trangThai,
          "UPDATE don_thuoc SET trang_thai = ? WHERE id = ?", trangThai, don);
    }
    assertThat(trangThai(don)).isEqualTo("DA_DUYET");
  }

  @Test
  @DisplayName("8. Đổi ngày kê của đơn đã duyệt: bị chặn")
  void doiNgayKe() {
    UUID don = donBacSiDaDuyet();
    biChan("L2: don da duyet, khong duoc doi ngay ke",
        "UPDATE don_thuoc SET ngay_ke = ngay_ke + 3 WHERE id = ?", don);
  }

  @Test
  @DisplayName("9. Tạo đơn mới ở ngay trạng thái Đã duyệt: bị chặn")
  void taoDonDaDuyet() {
    // Điền đủ các cột mà CHECK của V1 đòi hỏi, để chắc chắn chính trigger là lớp chặn
    biChan("L1: don moi phai bat dau tu DANG_DOC hoac CHO_XAC_NHAN",
        "INSERT INTO don_thuoc (nguoi_dung_id, loai, trang_thai, ngay_ke, xac_nhan_luc, duoc_si_id, duyet_luc)"
            + " VALUES (?, 'DON_BAC_SI', 'DA_DUYET', " + HOM_NAY + ", now(), ?, now())",
        nguoiDung, duocSi);
  }

  // ---- Thu hồi đơn duyệt nhầm ----

  @Test
  @DisplayName("10. Thu hồi đơn duyệt nhầm: được phép, nhưng không đặt mới được nữa")
  void thuHoiDon() {
    for (String ketQua : new String[] {"TU_CHOI", "KHUYEN_DI_KHAM"}) {
      UUID don = taoDon("DON_BAC_SI");
      UUID dong = themDong(don, 1, thuocKeDon);
      duyet(don, dong, 2);
      // Trước khi thu hồi vẫn đặt được, và còn 1 trong 2 đơn vị đã duyệt
      datThuoc(don, dong, 1, "TAI_QUAY", "TAI_QUAY");

      assertThat(db.update("UPDATE don_thuoc SET trang_thai = ?, ly_do = 'Duyệt nhầm' WHERE id = ?", ketQua, don))
          .isEqualTo(1);
      assertThat(trangThai(don)).isEqualTo(ketQua);

      // trg_kiem_dong_dat của V1 chỉ cho đặt khi đơn đang DA_DUYET
      UUID donDatMoi = taoDonDat(don, "TAI_QUAY", "TAI_QUAY");
      biChan("L1: don chua duoc duyet",
          "INSERT INTO dong_dat_thuoc (dat_thuoc_id, dong_don_id, so_luong) VALUES (?, ?, 1)", donDatMoi, dong);
    }
  }

  // ---- Tiện ích ----

  private void biChan(String thongBao, String sql, Object... thamSo) {
    Throwable loi = catchThrowable(() -> db.update(sql, thamSo));
    assertThat(loi).as("CSDL phải chặn: %s", sql).isNotNull();
    Throwable goc = NestedExceptionUtils.getMostSpecificCause(loi);
    assertThat(goc).isInstanceOf(SQLException.class).hasMessageContaining(thongBao);
    assertThat(((SQLException) goc).getSQLState()).as("lỗi do trigger ném ra").isEqualTo("P0001");
  }

  private UUID them(String insert, Object... thamSo) {
    return db.queryForObject(insert + " RETURNING id", UUID.class, thamSo);
  }

  private UUID taoNguoiDung(String vaiTro) {
    return them("INSERT INTO nguoi_dung (email, mat_khau_bam, ho_ten, vai_tro) VALUES (?, 'khong-dung', 'Thử', ?)",
        UUID.randomUUID() + "@example.com", vaiTro);
  }

  private UUID taoThuoc(boolean keDon) {
    return them("INSERT INTO thuoc (ten, slug, ke_don, gia) VALUES ('Thuốc thử', ?, ?, 1000)",
        UUID.randomUUID().toString(), keDon);
  }

  private UUID taoDon(String loai) {
    return them("INSERT INTO don_thuoc (nguoi_dung_id, loai, trang_thai, ngay_ke) VALUES (?, ?, 'CHO_XAC_NHAN', "
        + HOM_NAY + ")", nguoiDung, loai);
  }

  private UUID themDong(UUID don, int thuTu, UUID thuoc) {
    return them("INSERT INTO dong_don_thuoc (don_thuoc_id, thu_tu, thuoc_id, so_luong_ke) VALUES (?, ?, ?, 10)",
        don, thuTu, thuoc);
  }

  private void guiDuyet(UUID don) {
    db.update("UPDATE dong_don_thuoc SET da_xac_nhan = true WHERE don_thuoc_id = ?", don);
    db.update("UPDATE don_thuoc SET trang_thai = 'CHO_DUYET', xac_nhan_luc = now() WHERE id = ?", don);
  }

  /** Dược sĩ chốt số lượng trước, rồi mới chuyển sang Đã duyệt. */
  private void duyet(UUID don, UUID dong, int soLuong) {
    guiDuyet(don);
    db.update("UPDATE dong_don_thuoc SET so_luong_duyet = ? WHERE id = ?", soLuong, dong);
    db.update("UPDATE don_thuoc SET trang_thai = 'DA_DUYET', duoc_si_id = ?, duyet_luc = now() WHERE id = ?",
        duocSi, don);
  }

  private UUID donBacSiDaDuyet() {
    UUID don = taoDon("DON_BAC_SI");
    duyet(don, themDong(don, 1, thuocKeDon), 2);
    return don;
  }

  private UUID taoDonDat(UUID don, String cachNhan, String thanhToan) {
    return them("INSERT INTO dat_thuoc (nguoi_dung_id, don_thuoc_id, nha_thuoc_id, cach_nhan, thanh_toan, dia_chi_giao)"
        + " VALUES (?, ?, ?, ?, ?, 'Địa chỉ thử')", nguoiDung, don, nhaThuoc, cachNhan, thanhToan);
  }

  private UUID datThuoc(UUID don, UUID dong, int soLuong, String cachNhan, String thanhToan) {
    UUID donDat = taoDonDat(don, cachNhan, thanhToan);
    db.update("INSERT INTO dong_dat_thuoc (dat_thuoc_id, dong_don_id, so_luong) VALUES (?, ?, ?)",
        donDat, dong, soLuong);
    return donDat;
  }

  private String trangThai(UUID don) {
    return db.queryForObject("SELECT trang_thai FROM don_thuoc WHERE id = ?", String.class, don);
  }

  private int soDong(UUID don) {
    return db.queryForObject("SELECT count(*) FROM dong_don_thuoc WHERE don_thuoc_id = ?", Integer.class, don);
  }
}
