package com.team.health.catalog;

import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class BranchController {
  private final JdbcClient db;

  BranchController(JdbcClient db) {
    this.db = db;
  }

  @GetMapping("/api/v1/branches")
  List<Branch> list() {
    return db.sql("""
        SELECT id, ten AS name, dia_chi AS address, gio_mo_cua AS hours FROM nha_thuoc ORDER BY ten, id
        """).query(Branch.class).list();
  }

  record Branch(UUID id, String name, String address, String hours) {}
}
