package com.team.health.catalog.adapter.persistence;

import com.team.health.catalog.application.CatalogAdministration.*;
import com.team.health.catalog.application.CatalogWriteRepository;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class JdbcCatalogWriteRepository implements CatalogWriteRepository {
  private final JdbcClient db;

  JdbcCatalogWriteRepository(JdbcClient db) {
    this.db = db;
  }

  @Override
  public UUID createMedicine(MedicineInput input) {
    return medicine(db.sql("""
        INSERT INTO thuoc(ten, slug, so_dang_ky, dang_bao_che, quy_cach, ke_don, gia)
        VALUES (:name, :slug, :registration, :dosageForm, :size, :prescription, :price) RETURNING id
        """), input).query(UUID.class).single();
  }

  @Override
  public boolean editMedicine(UUID id, MedicineInput input) {
    return medicine(db.sql("""
        UPDATE thuoc SET ten = :name, slug = :slug, so_dang_ky = :registration, dang_bao_che = :dosageForm,
          quy_cach = :size, ke_don = :prescription, gia = :price WHERE id = :id
        """).param("id", id), input).update() == 1;
  }

  private JdbcClient.StatementSpec medicine(JdbcClient.StatementSpec sql, MedicineInput input) {
    return sql.param("name", input.name().strip()).param("slug", input.slug())
        .param("registration", input.registrationNumber()).param("dosageForm", input.dosageForm())
        .param("size", input.packageSize()).param("prescription", input.prescription()).param("price", input.price());
  }

  @Override
  public boolean setUnit(UUID medicine, String code, UnitInput input) {
    return db.sql("""
        INSERT INTO don_vi_ban(thuoc_id, ma, ten, he_so, gia)
        SELECT id, :code, :name, :factor, :price FROM thuoc WHERE id = :medicine
        ON CONFLICT (thuoc_id, ma) DO UPDATE SET ten = excluded.ten, he_so = excluded.he_so, gia = excluded.gia
        """).param("medicine", medicine).param("code", code).param("name", input.name().strip())
        .param("factor", input.factor()).param("price", input.price()).update() == 1;
  }
}
