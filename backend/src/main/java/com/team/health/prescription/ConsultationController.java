package com.team.health.prescription;

import static com.team.health.shared.ApiErrors.*;

import com.team.health.identity.Identity;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.OffsetDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/pharmacist/consultations")
class ConsultationController {
  private static final String AUTHORIZATION = "Authorization";
  private final JdbcClient db;
  private final Identity identity;

  ConsultationController(JdbcClient db, Identity identity) {
    this.db = db;
    this.identity = identity;
  }

  @GetMapping
  List<Consultation> queue(@RequestHeader(value = AUTHORIZATION, required = false) String auth) {
    UUID staff = pharmacist(auth);
    return db.sql(FIELDS + """
        WHERE trang_thai = 'CHO' OR (trang_thai = 'DANG_TU_VAN' AND duoc_si_id = :staff)
        ORDER BY tao_luc, id LIMIT 100
        """).param("staff", staff).query(Consultation.class).list();
  }

  @PostMapping("/{id}/claim")
  @Transactional
  View claim(@RequestHeader(value = AUTHORIZATION, required = false) String auth, @PathVariable UUID id) {
    UUID staff = pharmacist(auth);
    int updated = db.sql("""
        UPDATE tu_van SET trang_thai = 'DANG_TU_VAN', duoc_si_id = :staff
        WHERE id = :id AND trang_thai = 'CHO'
        """).param("staff", staff).param("id", id).update();
    var consultation = assigned(staff, id, false);
    if (updated != 1 && !"DANG_TU_VAN".equals(consultation.status())) {
      throw conflict("Phiên tư vấn không còn mở.");
    }
    db.sql("""
        INSERT INTO nhat_ky_truy_cap(nguoi_xem_id, chu_ho_so_id, hanh_dong)
        VALUES (:staff, (SELECT nguoi_dung_id FROM tu_van WHERE id = :id), 'XEM_TU_VAN')
        """).param("staff", staff).param("id", id).update();
    var messages = db.sql("""
        SELECT noi_dung AS content, tao_luc AS created_at FROM tin_nhan_tu_van
        WHERE tu_van_id = :id ORDER BY tao_luc, id
        """).param("id", id).query(Message.class).list();
    return new View(consultation, messages);
  }

  @PostMapping("/{id}/prescription")
  @ResponseStatus(HttpStatus.CREATED)
  @Transactional
  Issued issue(@RequestHeader(value = AUTHORIZATION, required = false) String auth,
               @PathVariable UUID id, @Valid @RequestBody Draft draft) {
    UUID staff = pharmacist(auth);
    var consultation = assigned(staff, id, true);
    if (consultation.prescriptionId() != null) {
      throw conflict("Phiên tư vấn đã có phiếu.");
    }
    UUID prescription = db.sql("""
        INSERT INTO don_thuoc(nguoi_dung_id, loai, trang_thai)
        SELECT nguoi_dung_id, 'PHIEU_DUOC_SI', 'CHO_XAC_NHAN' FROM tu_van WHERE id = :id RETURNING id
        """).param("id", id).query(UUID.class).single();
    var medicines = new HashSet<UUID>();
    int order = 0;
    for (var line : draft.items()) {
      if (!medicines.add(line.medicineId())) {
        throw badRequest("Không gửi trùng thuốc trong cùng một phiếu.");
      }
      int changed = db.sql("""
          INSERT INTO dong_don_thuoc(don_thuoc_id, thu_tu, ten_ai_doc, thuoc_id, so_luong_ke, cach_dung_goc)
          SELECT :rx, :position, t.ten, t.id, :quantity, :usage
          FROM thuoc t WHERE t.id = :medicine AND NOT t.ke_don
          """).param("rx", prescription).param("position", ++order).param("quantity", line.quantity())
          .param("usage", line.usage()).param("medicine", line.medicineId()).update();
      if (changed != 1) {
        throw conflict("Phiếu dược sĩ chỉ nhận thuốc không kê đơn có trong danh mục.");
      }
    }
    db.sql("UPDATE tu_van SET don_thuoc_id = :rx WHERE id = :id")
        .param("rx", prescription).param("id", id).update();
    return new Issued(prescription);
  }

  private Consultation assigned(UUID staff, UUID id, boolean lock) {
    return db.sql(FIELDS + """
        WHERE id = :id AND duoc_si_id = :staff AND trang_thai = 'DANG_TU_VAN'
        """ + (lock ? " FOR UPDATE" : ""))
        .param("id", id).param("staff", staff).query(Consultation.class).optional().orElseThrow(() -> missing());
  }

  private UUID pharmacist(String auth) {
    return identity.require(auth, "DUOC_SI").id();
  }

  private static final String FIELDS = """
      SELECT id, trang_thai AS status, don_thuoc_id AS prescription_id, tao_luc AS created_at FROM tu_van
      """;

  record Consultation(UUID id, String status, UUID prescriptionId, OffsetDateTime createdAt) {}
  record Message(String content, OffsetDateTime createdAt) {}
  record View(Consultation consultation, List<Message> messages) {}
  record Draft(@NotEmpty @Size(max = 50) List<@NotNull @Valid DraftLine> items) {}
  record DraftLine(@NotNull UUID medicineId, @NotNull @Positive Integer quantity, @Size(max = 500) String usage) {}
  record Issued(UUID id) {}
}
