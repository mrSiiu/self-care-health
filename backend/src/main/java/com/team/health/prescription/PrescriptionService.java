package com.team.health.prescription;

import static com.team.health.shared.ApiErrors.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
class PrescriptionService {
  private final JdbcClient db;
  private final PrescriptionFiles files;

  PrescriptionService(JdbcClient db, PrescriptionFiles files) {
    this.db = db;
    this.files = files;
  }

  UUID upload(UUID owner, MultipartFile file) {
    String key = files.upload(file);
    try {
      return db.sql("""
          INSERT INTO don_thuoc(nguoi_dung_id, loai, trang_thai, anh_key)
          VALUES (:owner, 'DON_BAC_SI', 'CHO_XAC_NHAN', :key) RETURNING id
          """).param("owner", owner).param("key", key).query(UUID.class).single();
    } catch (RuntimeException error) {
      files.delete(key);
      throw error;
    }
  }

  View view(UUID id, UUID owner) {
    return view(loadOwned(id, owner, false));
  }

  List<ListEntry> list(UUID owner, int page) {
    if (page < 0) {
      throw badRequest("Số trang không hợp lệ.");
    }
    return db.sql("""
        SELECT id, loai AS type, trang_thai AS status, tao_luc AS created_at, version
        FROM don_thuoc WHERE nguoi_dung_id = :owner
        ORDER BY tao_luc DESC, id LIMIT 24 OFFSET :offset
        """).param("owner", owner).param("offset", (long) page * 24).query(ListEntry.class).list();
  }

  @Transactional
  void edit(UUID id, UUID owner, Draft draft) {
    var header = loadOwned(id, owner, true);
    requireState(header, draft.version(), "CHO_XAC_NHAN");
    if (!"DON_BAC_SI".equals(header.type())) {
      throw conflict("Phiếu tư vấn chỉ được xác nhận. Dược sĩ chịu trách nhiệm về nội dung phiếu.");
    }
    checkDate(draft.prescribedDate());
    db.sql("DELETE FROM dong_don_thuoc WHERE don_thuoc_id = :id").param("id", id).update();
    int index = 0;
    for (var item : draft.items()) {
      db.sql("""
          INSERT INTO dong_don_thuoc(don_thuoc_id, thu_tu, ten_ai_doc, so_luong_ke, cach_dung_goc, da_sua)
          VALUES (:id, :index, :name, :quantity, :usage, true)
          """).param("id", id).param("index", ++index).param("name", item.name().strip())
          .param("quantity", item.quantity()).param("usage", item.usage()).update();
    }
    db.sql("UPDATE don_thuoc SET ngay_ke = :date, version = version + 1 WHERE id = :id")
        .param("date", draft.prescribedDate()).param("id", id).update();
  }

  @Transactional
  void confirm(UUID id, UUID owner, int version) {
    requireState(loadOwned(id, owner, true), version, "CHO_XAC_NHAN");
    int count = db.sql("UPDATE dong_don_thuoc SET da_xac_nhan = true WHERE don_thuoc_id = :id")
        .param("id", id).update();
    if (count == 0) {
      throw conflict("Cần nhập và xác nhận ít nhất một dòng thuốc.");
    }
    db.sql("""
        UPDATE don_thuoc SET trang_thai = 'CHO_DUYET', xac_nhan_luc = now(), version = version + 1
        WHERE id = :id
        """).param("id", id).update();
  }

  List<QueueEntry> queue() {
    return db.sql("""
        SELECT id, tao_luc AS created_at, loai AS type, version
        FROM don_thuoc
        WHERE trang_thai = 'CHO_DUYET' AND (nhan_duyet_den IS NULL OR nhan_duyet_den <= now())
        ORDER BY tao_luc, id LIMIT 100
        """).query(QueueEntry.class).list();
  }

  @Transactional
  View claim(UUID id, UUID pharmacist) {
    int changed = db.sql("""
        UPDATE don_thuoc SET nguoi_nhan_duyet_id = :staff, nhan_duyet_den = now() + interval '15 minutes'
        WHERE id = :id AND trang_thai = 'CHO_DUYET' AND
              (nguoi_nhan_duyet_id = :staff OR nhan_duyet_den IS NULL OR nhan_duyet_den <= now())
        """).param("staff", pharmacist).param("id", id).update();
    if (changed != 1) {
      throw conflict("Đơn đã được xử lý hoặc đang được dược sĩ khác giữ.");
    }
    var header = loadClaimed(id, pharmacist, false);
    audit(pharmacist, header.owner(), "XEM_DON_THUOC");
    return view(header);
  }

  String attachment(UUID id, UUID user, boolean staff) {
    var header = staff ? loadClaimed(id, user, false) : loadOwned(id, user, false);
    if (header.imageKey() == null) {
      throw missing();
    }
    if (staff) {
      audit(user, header.owner(), "XEM_ANH_DON_THUOC");
    }
    return header.imageKey();
  }

  @Transactional
  void decide(UUID id, UUID pharmacist, Decision decision) {
    Header header = loadForDecision(id, pharmacist, decision.status());
    checkVersion(header, decision.version());
    if (decision.status() == DecisionStatus.DA_DUYET) {
      approveLines(id, header, decision.items());
    } else if (decision.reason() == null || decision.reason().isBlank() ||
        (decision.items() != null && !decision.items().isEmpty())) {
      throw badRequest("Cần lý do và không gửi dòng duyệt khi từ chối hoặc khuyên đi khám.");
    }
    db.sql("""
        UPDATE don_thuoc SET trang_thai = :status, duoc_si_id = :staff, duyet_luc = now(),
            ly_do = :reason, version = version + 1, nguoi_nhan_duyet_id = NULL, nhan_duyet_den = NULL
        WHERE id = :id
        """).param("status", decision.status().name()).param("staff", pharmacist)
        .param("reason", decision.reason()).param("id", id).update();
  }

  private Header loadForDecision(UUID id, UUID pharmacist, DecisionStatus status) {
    if (status == DecisionStatus.DA_DUYET) {
      return loadClaimed(id, pharmacist, true);
    }
    return db.sql(HEADER + """
        WHERE id = :id AND (
          (trang_thai = 'CHO_DUYET' AND nguoi_nhan_duyet_id = :staff AND nhan_duyet_den > now())
          OR (trang_thai = 'DA_DUYET' AND duoc_si_id = :staff)
        ) FOR UPDATE
        """).param("id", id).param("staff", pharmacist)
        .query(Header.class).optional().orElseThrow(() -> missing());
  }

  private void approveLines(UUID id, Header header, List<ReviewLine> items) {
    if (items == null || items.isEmpty() || items.stream().noneMatch(line -> line.quantity() > 0)) {
      throw badRequest("Cần duyệt ít nhất một dòng có số lượng lớn hơn 0.");
    }
    if ("DON_BAC_SI".equals(header.type()) && header.prescribedDate() == null) {
      throw conflict("Đơn bác sĩ cần có ngày kê trước khi duyệt.");
    }
    var lines = new HashSet<UUID>();
    for (var item : items) {
      if (!lines.add(item.lineId()) || (item.quantity() > 0 && item.medicineId() == null)) {
        throw badRequest("Dòng duyệt bị trùng hoặc thiếu thuốc đã xác định.");
      }
      int changed = db.sql("""
          UPDATE dong_don_thuoc SET thuoc_id = :medicine, so_luong_duyet = :quantity
          WHERE id = :line AND don_thuoc_id = :id AND da_xac_nhan
          AND (so_luong_ke IS NULL OR so_luong_ke >= :quantity)
          """).param("medicine", item.medicineId()).param("quantity", item.quantity())
          .param("line", item.lineId()).param("id", id).update();
      if (changed != 1) {
        throw conflict("Dòng thuốc không hợp lệ hoặc số lượng vượt quá đơn.");
      }
    }
  }

  private Header loadOwned(UUID id, UUID owner, boolean lock) {
    return db.sql(HEADER + " WHERE id = :id AND nguoi_dung_id = :owner" + (lock ? " FOR UPDATE" : ""))
        .param("id", id).param("owner", owner).query(Header.class).optional().orElseThrow(() -> missing());
  }

  private Header loadClaimed(UUID id, UUID pharmacist, boolean lock) {
    return db.sql(HEADER + """
        WHERE id = :id AND trang_thai = 'CHO_DUYET'
          AND nguoi_nhan_duyet_id = :staff AND nhan_duyet_den > now()
        """ + (lock ? " FOR UPDATE" : ""))
        .param("id", id).param("staff", pharmacist).query(Header.class).optional().orElseThrow(() -> missing());
  }

  private View view(Header header) {
    var items = db.sql("""
        SELECT id, ten_ai_doc AS name, thuoc_id AS medicine_id, so_luong_ke AS requested_quantity,
               so_luong_duyet AS approved_quantity, cach_dung_goc AS usage
        FROM dong_don_thuoc WHERE don_thuoc_id = :id ORDER BY thu_tu
        """).param("id", header.id()).query(Line.class).list();
    return new View(header.id(), header.status(), header.type(), header.prescribedDate(), header.version(),
        header.reason(), header.imageKey() != null, items);
  }

  private void audit(UUID reader, UUID owner, String action) {
    db.sql("INSERT INTO nhat_ky_truy_cap(nguoi_xem_id, chu_ho_so_id, hanh_dong) VALUES (:reader,:owner,:action)")
        .param("reader", reader).param("owner", owner).param("action", action).update();
  }

  private static void checkDate(LocalDate date) {
    if (date != null && date.isAfter(LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")))) {
      throw badRequest("Ngày kê không được nằm trong tương lai.");
    }
  }

  private static void requireState(Header header, int version, String state) {
    if (!state.equals(header.status())) {
      throw conflict("Đơn không còn ở trạng thái cho phép.");
    }
    checkVersion(header, version);
  }

  private static void checkVersion(Header header, int version) {
    if (version != header.version()) {
      throw conflict("Đơn đã thay đổi hoặc không còn ở trạng thái cho phép.");
    }
  }

  private static final String HEADER = """
      SELECT id, nguoi_dung_id AS owner, loai AS type, trang_thai AS status,
             ngay_ke AS prescribed_date, anh_key AS image_key, version, ly_do AS reason
      FROM don_thuoc
      """;

  record Header(UUID id, UUID owner, String type, String status, LocalDate prescribedDate,
                String imageKey, int version, String reason) {}
  record Line(UUID id, String name, UUID medicineId, Integer requestedQuantity, int approvedQuantity, String usage) {}
  record View(UUID id, String status, String type, LocalDate prescribedDate, int version,
              String reason, boolean hasImage, List<Line> items) {}
  record QueueEntry(UUID id, OffsetDateTime createdAt, String type, int version) {}
  record ListEntry(UUID id, String type, String status, OffsetDateTime createdAt, int version) {}
  record Draft(@NotNull @PositiveOrZero Integer version, LocalDate prescribedDate,
               @NotEmpty @Size(max = 50) List<@Valid @NotNull DraftLine> items) {}
  record DraftLine(@NotBlank @Size(max = 255) String name, @NotNull @Positive Integer quantity,
                   @Size(max = 500) String usage) {}
  record ReviewLine(@NotNull UUID lineId, UUID medicineId, @NotNull @PositiveOrZero Integer quantity) {}
  enum DecisionStatus { DA_DUYET, TU_CHOI, KHUYEN_DI_KHAM }
  record Decision(@NotNull @PositiveOrZero Integer version, @NotNull DecisionStatus status,
                  @Size(max = 500) String reason, @Size(max = 50) List<@Valid @NotNull ReviewLine> items) {}
}
