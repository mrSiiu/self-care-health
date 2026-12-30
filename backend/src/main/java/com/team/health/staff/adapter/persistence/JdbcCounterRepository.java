package com.team.health.staff.adapter.persistence;

import com.team.health.staff.application.CounterRepository;
import com.team.health.staff.application.CounterService.*;
import java.time.OffsetDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcCounterRepository implements CounterRepository {
  private static final String RECEIPT = """
      id, dat_thuoc_id AS order_id, tien_mat AS cash, chuyen_khoan AS transfer,
      tham_chieu_chuyen_khoan AS transfer_reference, thu_luc AS collected_at
      """;
  private final JdbcClient db;

  JdbcCounterRepository(JdbcClient db) {
    this.db = db;
  }

  @Override
  public Optional<Customer> findByPhone(UUID branch, String phone) {
    return db.sql("""
        SELECT u.id, u.ho_ten AS name, '***' || right(c.dien_thoai, 4) AS masked_phone
        FROM lien_he_da_xac_minh c JOIN nguoi_dung u ON u.id = c.nguoi_dung_id
        JOIN dong_y_ho_tro_chi_nhanh a ON a.nguoi_dung_id = u.id
        WHERE c.dien_thoai = :phone AND a.nha_thuoc_id = :branch AND NOT u.bi_khoa
        FOR SHARE OF a, c
        """).param("phone", phone).param("branch", branch).query(Customer.class).optional();
  }

  @Override
  public boolean lockConsent(UUID branch, UUID customer) {
    return db.sql("""
        SELECT 1 FROM dong_y_ho_tro_chi_nhanh a
        WHERE nha_thuoc_id = :branch AND nguoi_dung_id = :customer FOR SHARE OF a
        """).param("branch", branch).param("customer", customer).query(Integer.class).optional().isPresent();
  }

  @Override
  public List<PastOrder> pastOrders(UUID branch, UUID customer) {
    return db.sql("""
        SELECT o.id, o.tao_luc, o.trang_thai, o.tong_tien, ARRAY(
          SELECT t.ten FROM dong_dat_thuoc d JOIN dong_don_thuoc l ON l.id = d.dong_don_id
          JOIN thuoc t ON t.id = l.thuoc_id WHERE d.dat_thuoc_id = o.id ORDER BY l.thu_tu, l.id
        ) AS products
        FROM dat_thuoc o WHERE o.nha_thuoc_id = :branch AND o.nguoi_dung_id = :customer
        ORDER BY o.tao_luc DESC, o.id LIMIT 20
        """).param("branch", branch).param("customer", customer).query((row, index) ->
        new PastOrder(row.getObject("id", UUID.class), row.getObject("tao_luc", OffsetDateTime.class),
            row.getString("trang_thai"), row.getBigDecimal("tong_tien"),
            Arrays.asList((String[]) row.getArray("products").getArray()))).list();
  }

  @Override
  public void audit(UUID staff, UUID customer) {
    db.sql("""
        INSERT INTO nhat_ky_truy_cap(nguoi_xem_id, chu_ho_so_id, hanh_dong)
        VALUES (:staff, :customer, 'TRA_DON_CU_TAI_CHI_NHANH')
        """).param("staff", staff).param("customer", customer).update();
  }

  @Override
  public Optional<Sale> lockSale(UUID branch, UUID order) {
    return db.sql("""
        SELECT trang_thai AS status, tong_tien AS total FROM dat_thuoc
        WHERE id = :order AND nha_thuoc_id = :branch FOR UPDATE
        """).param("order", order).param("branch", branch).query(Sale.class).optional();
  }

  @Override
  public Optional<Receipt> findReceipt(UUID order) {
    return db.sql("SELECT " + RECEIPT + " FROM thu_tien_dat_thuoc WHERE dat_thuoc_id = :order")
        .param("order", order).query(Receipt.class).optional();
  }

  @Override
  public Receipt record(UUID staff, UUID branch, UUID order, Payment input) {
    return db.sql("""
        INSERT INTO thu_tien_dat_thuoc(dat_thuoc_id, nha_thuoc_id, nhan_vien_id, tien_mat, chuyen_khoan,
                                      tham_chieu_chuyen_khoan)
        VALUES (:order, :branch, :staff, :cash, :transfer, :reference) RETURNING
        """ + RECEIPT).param("order", order).param("branch", branch).param("staff", staff)
        .param("cash", input.cash()).param("transfer", input.transfer()).param("reference", input.transferReference())
        .query(Receipt.class).single();
  }

  @Override
  public ShiftTotals shiftTotals(UUID branch, OffsetDateTime from, OffsetDateTime to) {
    return db.sql("""
        SELECT coalesce(sum(tien_mat), 0) AS cash, coalesce(sum(chuyen_khoan), 0) AS transfer,
               coalesce(sum(tien_mat + chuyen_khoan), 0) AS total, count(*) AS receipts
        FROM thu_tien_dat_thuoc WHERE nha_thuoc_id = :branch AND thu_luc >= :from AND thu_luc < :to
        """).param("branch", branch).param("from", from).param("to", to).query(ShiftTotals.class).single();
  }

  @Override
  public List<ShiftEntry> shiftEntries(UUID branch, OffsetDateTime from, OffsetDateTime to, long offset) {
    return db.sql("""
        SELECT id, dat_thuoc_id AS order_id, tien_mat AS cash, chuyen_khoan AS transfer, thu_luc AS collected_at
        FROM thu_tien_dat_thuoc WHERE nha_thuoc_id = :branch AND thu_luc >= :from AND thu_luc < :to
        ORDER BY thu_luc, id LIMIT 50 OFFSET :offset
        """).param("branch", branch).param("from", from).param("to", to).param("offset", offset)
        .query(ShiftEntry.class).list();
  }
}
