package com.team.health.catalog.application;

import com.team.health.catalog.application.CatalogService.*;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CatalogRepository {
  List<Medicine> search(String q, Boolean prescription, int limit, long offset);

  Optional<Medicine> findBySlug(String slug);

  List<Ingredient> ingredients(UUID id);

  /** Toàn bộ thuốc có hoạt chất, để so tên trên đơn. */
  List<MedicineSuggestions.Matchable> matchable();

  List<SaleUnit> units(UUID id);
  List<Branch> branches();
}
