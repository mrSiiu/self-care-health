package com.team.health.catalog.adapter.web;

import com.team.health.catalog.application.CatalogService;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class BranchController {
  private final CatalogService catalog;

  BranchController(CatalogService catalog) {
    this.catalog = catalog;
  }

  @GetMapping("/api/v1/branches")
  List<CatalogService.Branch> list() {
    return catalog.list();
  }
}
