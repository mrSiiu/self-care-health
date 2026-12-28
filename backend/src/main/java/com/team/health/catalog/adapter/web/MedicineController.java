package com.team.health.catalog.adapter.web;

import com.team.health.catalog.application.CatalogService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/medicines")
public class MedicineController {
  private final CatalogService catalog;

  MedicineController(CatalogService catalog) {
    this.catalog = catalog;
  }

  @GetMapping
  CatalogService.Page search(@RequestParam(defaultValue = "") String q,
                             @RequestParam(required = false) Boolean prescription,
                             @RequestParam(defaultValue = "0") int page) {
    return catalog.search(q, prescription, page);
  }

  @GetMapping("/{slug}")
  CatalogService.Detail detail(@PathVariable String slug) {
    return catalog.detail(slug);
  }
}
