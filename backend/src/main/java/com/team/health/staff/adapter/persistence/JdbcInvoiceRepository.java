package com.team.health.staff.adapter.persistence;

import com.team.health.staff.application.InvoiceProvider;
import com.team.health.staff.application.InvoiceRepository;
import com.team.health.staff.application.InvoiceService.*;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcInvoiceRepository implements InvoiceRepository {
  private final JdbcClient db;

  JdbcInvoiceRepository(JdbcClient db) {
    this.db = db;
  }

  @Override
  public void enqueue(UUID staff, UUID branch, UUID order) {
    db.sql("""
        INSERT INTO hoa_don_dien_tu(dat_thuoc_id, nha_thuoc_id, nguoi_yeu_cau_id, du_lieu)
        SELECT o.id, o.nha_thuoc_id, :staff, jsonb_build_object(
          'orderId', o.id, 'branchId', o.nha_thuoc_id, 'totalVnd', o.tong_tien,
          'collectedAt', r.thu_luc, 'cashVnd', r.tien_mat, 'transferVnd', r.chuyen_khoan,
          'items', (SELECT jsonb_agg(jsonb_build_object('name', t.ten, 'unit', l.ma_don_vi,
                        'quantity', coalesce(l.so_luong_ban, l.so_luong), 'unitPriceVnd', l.don_gia) ORDER BY d.thu_tu)
                    FROM dong_dat_thuoc l JOIN dong_don_thuoc d ON d.id = l.dong_don_id
                    JOIN thuoc t ON t.id = d.thuoc_id WHERE l.dat_thuoc_id = o.id)
        )
        FROM dat_thuoc o JOIN thu_tien_dat_thuoc r ON r.dat_thuoc_id = o.id
        WHERE o.id = :order AND o.nha_thuoc_id = :branch AND o.trang_thai = 'HOAN_TAT'
        ON CONFLICT (dat_thuoc_id) DO NOTHING
        """).param("order", order).param("branch", branch).param("staff", staff).update();
  }

  @Override
  public Optional<Invoice> find(UUID branch, UUID order) {
    return db.sql("""
        SELECT id, dat_thuoc_id AS order_id, trang_thai AS status, so_hoa_don AS invoice_number, phat_hanh_luc AS issued_at
        FROM hoa_don_dien_tu WHERE nha_thuoc_id = :branch AND dat_thuoc_id = :order
        """).param("branch", branch).param("order", order).query(Invoice.class).optional();
  }

  @Override
  public Optional<Claim> claim(UUID branch, UUID order, UUID attempt) {
    return db.sql("""
        UPDATE hoa_don_dien_tu SET trang_thai = 'ISSUING', thu_den = now() + interval '2 minutes', ma_lan_thu = :attempt
        WHERE nha_thuoc_id = :branch AND dat_thuoc_id = :order
          AND (trang_thai IN ('PENDING','RETRYABLE') OR (trang_thai = 'ISSUING' AND thu_den <= now()))
        RETURNING id, ma_lan_thu AS attempt, du_lieu::text AS snapshot
        """).param("branch", branch).param("order", order).param("attempt", attempt).query(Claim.class).optional();
  }

  @Override
  public void issued(Claim claim, InvoiceProvider.Issued result) {
    db.sql("""
        UPDATE hoa_don_dien_tu SET trang_thai = 'ISSUED', so_hoa_don = :number, pdf = :pdf,
                                  phat_hanh_luc = now(), ma_lan_thu = NULL, thu_den = NULL
        WHERE id = :id AND ma_lan_thu = :attempt
        """).param("id", claim.id()).param("attempt", claim.attempt()).param("number", result.number().strip())
        .param("pdf", result.pdf()).update();
  }

  @Override
  public void retry(Claim claim) {
    db.sql("""
        UPDATE hoa_don_dien_tu SET trang_thai = 'RETRYABLE', ma_lan_thu = NULL, thu_den = NULL
        WHERE id = :id AND ma_lan_thu = :attempt
        """).param("id", claim.id()).param("attempt", claim.attempt()).update();
  }

  @Override
  public Optional<byte[]> printable(UUID branch, UUID order) {
    return db.sql("""
        SELECT pdf FROM hoa_don_dien_tu
        WHERE nha_thuoc_id = :branch AND dat_thuoc_id = :order AND trang_thai = 'ISSUED'
        """).param("branch", branch).param("order", order).query((row, index) -> row.getBytes("pdf")).optional();
  }
}
