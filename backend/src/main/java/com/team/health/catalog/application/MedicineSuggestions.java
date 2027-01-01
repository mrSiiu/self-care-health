package com.team.health.catalog.application;

import com.team.health.catalog.application.CatalogService.Medicine;
import com.team.health.catalog.domain.MedicineMatcher;
import com.team.health.catalog.domain.MedicineMatcher.Match;
import java.util.List;
import org.springframework.stereotype.Service;

/** Gợi ý để dược sĩ tự chọn. Không ghi kết quả vào đơn. */
@Service
public class MedicineSuggestions {
  private static final int LIMIT = 5;
  private final CatalogRepository repository;

  MedicineSuggestions(CatalogRepository repository) {
    this.repository = repository;
  }

  /** Kết quả theo đúng thứ tự tên gửi lên. */
  public List<Result> suggest(List<String> names) {
    var catalog = repository.matchable().stream().map(entry -> new MedicineMatcher.Candidate<>(entry,
        entry.medicine().name(), entry.medicine().dosageForm(), entry.ingredients())).toList();
    return names.stream().map(name -> new Result(name, MedicineMatcher.suggest(name, catalog, LIMIT).stream()
        .map(found -> new Suggestion(found.medicine().medicine(), found.medicine().ingredients().stream()
            .map(i -> new Strength(i.name(), i.strength())).toList(), found.match())).toList())).toList();
  }

  public record Matchable(Medicine medicine, List<MedicineMatcher.Ingredient> ingredients) {}

  public record Result(String name, List<Suggestion> items) {}

  public record Suggestion(Medicine medicine, List<Strength> ingredients, Match match) {}

  public record Strength(String name, String strength) {}
}
