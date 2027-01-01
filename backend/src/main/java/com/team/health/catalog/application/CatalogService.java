package com.team.health.catalog.application;

import static com.team.health.shared.BusinessException.badRequest;
import static com.team.health.shared.BusinessException.missing;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class CatalogService {
  private static final int SIZE = 24;
  private final CatalogRepository repository;

  CatalogService(CatalogRepository repository) {
    this.repository = repository;
  }

  public Page search(String q,
              Boolean prescription,
              int page) {
    if (q.length() > 200 || page < 0) {
      throw badRequest("Từ khóa hoặc số trang không hợp lệ.");
    }
    var matches = repository.search(q.strip(), prescription, SIZE + 1, (long) page * SIZE);
    return new Page(matches.subList(0, Math.min(matches.size(), SIZE)), page, matches.size() > SIZE);
  }

  public Detail detail(String slug) {
    var medicine = repository.findBySlug(slug).orElseThrow(() -> missing());
    var ingredients = repository.ingredients(medicine.id());
    return new Detail(medicine, ingredients, repository.units(medicine.id()));
  }

  public record Medicine(UUID id, String name, String slug, String registrationNumber, String dosageForm,
                  String packageSize, boolean prescription, BigDecimal price) {}
  public record Ingredient(UUID id, String name, String strength) {}
  public record Detail(Medicine medicine, List<Ingredient> ingredients, List<SaleUnit> units) {}
  public record SaleUnit(String code, String name, int factor, BigDecimal price) {}
  public record Page(List<Medicine> items, int page, boolean hasNext) {}

  public List<Branch> list() {
    return repository.branches();
  }

  public record Branch(UUID id, String name, String address, String hours) {}
}
