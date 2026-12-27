package com.team.health.catalog;

import static com.team.health.shared.ApiErrors.badRequest;
import static com.team.health.shared.ApiErrors.missing;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/medicines")
public class MedicineController {
  private static final int SIZE = 24;
  private static final String FIELDS = """
      SELECT t.id, t.ten AS name, t.slug, t.so_dang_ky AS registration_number,
             t.dang_bao_che AS dosage_form, t.quy_cach AS package_size,
             t.ke_don AS prescription, t.gia AS price
      FROM thuoc t
      """;

  private final JdbcClient db;

  MedicineController(JdbcClient db) {
    this.db = db;
  }

  @GetMapping
  Page search(@RequestParam(defaultValue = "") String q,
              @RequestParam(required = false) Boolean prescription,
              @RequestParam(defaultValue = "0") int page) {
    if (q.length() > 200 || page < 0) {
      throw badRequest("Từ khóa hoặc số trang không hợp lệ.");
    }
    var matches = db.sql(FIELDS + """
        WHERE (CAST(:prescription AS boolean) IS NULL OR t.ke_don = :prescription)
          AND (strpos(lower(t.ten), lower(:q)) > 0
               OR strpos(lower(coalesce(t.so_dang_ky, '')), lower(:q)) > 0
               OR EXISTS (
                   SELECT 1 FROM thuoc_hoat_chat th JOIN hoat_chat h ON h.id = th.hoat_chat_id
                   WHERE th.thuoc_id = t.id AND strpos(lower(h.ten), lower(:q)) > 0
               ))
        ORDER BY t.ten, t.id
        LIMIT :limit OFFSET :offset
        """)
        .param("prescription", prescription).param("q", q.strip())
        .param("limit", SIZE + 1).param("offset", (long) page * SIZE)
        .query(Medicine.class).list();
    return new Page(matches.subList(0, Math.min(matches.size(), SIZE)), page, matches.size() > SIZE);
  }

  @GetMapping("/{slug}")
  Detail detail(@PathVariable String slug) {
    var medicine = db.sql(FIELDS + " WHERE t.slug = :slug").param("slug", slug)
        .query(Medicine.class).optional().orElseThrow(() -> missing());
    var ingredients = db.sql("""
        SELECT h.ten AS name, th.ham_luong AS strength
        FROM thuoc_hoat_chat th JOIN hoat_chat h ON h.id = th.hoat_chat_id
        WHERE th.thuoc_id = :id ORDER BY h.ten
        """).param("id", medicine.id()).query(Ingredient.class).list();
    return new Detail(medicine, ingredients);
  }

  record Medicine(UUID id, String name, String slug, String registrationNumber, String dosageForm,
                  String packageSize, boolean prescription, BigDecimal price) {}
  record Ingredient(String name, String strength) {}
  record Detail(Medicine medicine, List<Ingredient> ingredients) {}
  record Page(List<Medicine> items, int page, boolean hasNext) {}
}
