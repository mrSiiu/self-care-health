package com.team.health.catalog.adapter.persistence;

import com.team.health.catalog.application.CatalogRepository;
import com.team.health.catalog.application.CatalogService.*;
import com.team.health.catalog.application.MedicineSuggestions.Matchable;
import com.team.health.catalog.domain.MedicineMatcher;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcCatalogRepository implements CatalogRepository {
  private final JdbcClient db;

  private static final String FIELDS = """
      SELECT t.id, t.ten AS name, t.slug, t.so_dang_ky AS registration_number,
             t.dang_bao_che AS dosage_form, t.quy_cach AS package_size,
             t.ke_don AS prescription, t.gia AS price
      FROM thuoc t
      """;

  JdbcCatalogRepository(JdbcClient db) {
    this.db = db;
  }

  @Override
  public List<Medicine> search(String q, Boolean prescription, int limit, long offset) {
    return db.sql(FIELDS + """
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
      .param("prescription", prescription).param("q", q)
      .param("limit", limit).param("offset", offset)
      .query(Medicine.class).list();
  }

  @Override
  public Optional<Medicine> findBySlug(String slug) {
    return db.sql(FIELDS + " WHERE t.slug = :slug").param("slug", slug)
      .query(Medicine.class).optional();
  }

  @Override
  public List<Ingredient> ingredients(UUID id) {
    return db.sql("""
      SELECT h.id, h.ten AS name, th.ham_luong AS strength
      FROM thuoc_hoat_chat th JOIN hoat_chat h ON h.id = th.hoat_chat_id
      WHERE th.thuoc_id = :id ORDER BY h.ten
      """).param("id", id).query(Ingredient.class).list();
  }

  @Override
  public List<Matchable> matchable() {
    record Row(UUID medicine, String name, String internationalName, String strength) {}
    Map<UUID, List<MedicineMatcher.Ingredient>> ingredients = db.sql("""
      SELECT th.thuoc_id AS medicine, h.ten AS name, h.ten_quoc_te AS international_name, th.ham_luong AS strength
      FROM thuoc_hoat_chat th JOIN hoat_chat h ON h.id = th.hoat_chat_id ORDER BY h.ten
      """).query(Row.class).list().stream().collect(Collectors.groupingBy(Row::medicine,
        Collectors.mapping(r -> new MedicineMatcher.Ingredient(r.name(), r.internationalName(), r.strength()),
            Collectors.toList())));
    return db.sql(FIELDS + " ORDER BY t.ten, t.id").query(Medicine.class).list().stream()
        .filter(medicine -> ingredients.containsKey(medicine.id()))
        .map(medicine -> new Matchable(medicine, ingredients.get(medicine.id()))).toList();
  }

  @Override
  public List<Branch> branches() {
    return db.sql("""
      SELECT id, ten AS name, dia_chi AS address, gio_mo_cua AS hours FROM nha_thuoc ORDER BY ten, id
      """).query(Branch.class).list();
  }

  @Override
  public List<SaleUnit> units(UUID id) {
    return db.sql("""
        SELECT ma AS code, ten AS name, he_so AS factor, gia AS price FROM don_vi_ban
        WHERE thuoc_id = :id ORDER BY he_so, ma
        """).param("id", id).query(SaleUnit.class).list();
  }
}
