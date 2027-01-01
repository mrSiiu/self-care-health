package com.team.health.catalog.domain;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Gợi ý thuốc trong danh mục cho một tên trên đơn. Chỉ bỏ qua khác biệt về cách viết (dấu, chữ hoa, chữ lặp, đuôi e...).
 * Không đo số chữ khác nhau, vì Omeprazole và Esomeprazole viết gần giống nhưng là hai hoạt chất.
 * Không chắc hàm lượng thì không gợi ý.
 */
public final class MedicineMatcher {
  public enum Match { DUNG_TEN_THUOC, CUNG_HOAT_CHAT }

  public record Ingredient(String name, String internationalName, String strength) {}

  public record Candidate<T>(T medicine, String name, String dosageForm, List<Ingredient> ingredients) {}

  public record Suggestion<T>(T medicine, Match match) {}

  private record Strength(BigDecimal amount, String unit, BigDecimal perMl) {}

  /** branded: đơn ghi cả tên hoạt chất và tên thuốc trong ngoặc. Nếu không, một tên có thể là một trong hai. */
  private record Written(List<String> names, Set<String> brands, List<Strength> strengths, boolean branded) {}

  private static final String NUMBER = "\\d+(?:[.,]\\d+)?";
  private static final Pattern STRENGTH = Pattern.compile("(" + NUMBER + ")\\s*(mcg|µg|μg|ug|mg|g|iu|ui|%)(?![\\p{L}\\d])"
      + "(?:\\s*/\\s*(" + NUMBER + ")?\\s*ml(?![\\p{L}\\d]))?");
  /** "1.000 mg" có thể là 1 hoặc 1000, nên coi như không đọc được hàm lượng. */
  private static final Pattern AMBIGUOUS = Pattern.compile("[1-9]\\d*[.,]\\d{3}");
  private static final Pattern PARENTHESES = Pattern.compile("\\(([^()]*)\\)");
  private static final Pattern SEPARATORS = Pattern.compile("[+,&;%]|\\s/\\s");
  /** Từ chỉ dạng thuốc hoặc gốc muối, không phải tên. */
  private static final Set<String> NOISE = Set.of("tab", "tabs", "tablet", "tablets", "cap", "caps", "capsule", "capsules",
      "vien", "nen", "nang", "bp", "usp", "clohydrat", "hydroclorid", "hydrochlorid", "hydrochloride", "hcl",
      "monohydrat", "monohydrate", "dihydrat", "dihydrate", "trihydrat", "trihydrate");

  private MedicineMatcher() {}

  /** Xếp đúng tên trước, rồi thuốc viên thường trước các dạng khác. */
  public static <T> List<Suggestion<T>> suggest(String prescribed, List<Candidate<T>> catalog, int limit) {
    var written = parse(prescribed);
    if (written.strengths().isEmpty()) {
      return List.of();
    }
    record Ranked<T>(Candidate<T> candidate, Match match) {}
    return catalog.stream()
        .flatMap(candidate -> match(written, candidate).map(match -> new Ranked<>(candidate, match)).stream())
        .sorted(Comparator.<Ranked<T>>comparingInt(r -> r.match().ordinal())
            .thenComparingInt(r -> plainTablet(r.candidate().dosageForm()) ? 0 : 1)
            .thenComparing(r -> r.candidate().name()))
        .limit(limit).map(r -> new Suggestion<>(r.candidate().medicine(), r.match())).toList();
  }

  private static <T> Optional<Match> match(Written written, Candidate<T> candidate) {
    var strengths = candidate.ingredients().stream().map(i -> single(i.strength())).toList();
    if (strengths.isEmpty() || strengths.contains(null)) {
      return Optional.empty();
    }
    boolean sameIngredients = sameIngredients(written, candidate.ingredients(), strengths);
    boolean sameBrand = written.brands().contains(brand(candidate.name(), strengths)) && sameAmounts(written.strengths(), strengths);
    // Đơn ghi cả hoạt chất thì tên thuốc trùng vẫn phải đúng hoạt chất đó.
    if (sameBrand && (!written.branded() || sameIngredients)) {
      return Optional.of(Match.DUNG_TEN_THUOC);
    }
    return sameIngredients ? Optional.of(Match.CUNG_HOAT_CHAT) : Optional.empty();
  }

  private static boolean sameIngredients(Written written, List<Ingredient> ingredients, List<Strength> strengths) {
    var names = written.names();
    if (names.size() != ingredients.size() || names.size() != written.strengths().size()) {
      return false;
    }
    var rest = new ArrayList<Integer>();
    for (int i = 0; i < ingredients.size(); i++) {
      rest.add(i);
    }
    for (int i = 0; i < names.size(); i++) {
      String name = canonical(names.get(i), written.strengths());
      var strength = written.strengths().get(i);
      var found = rest.stream().filter(k -> strength.equals(strengths.get(k)) && aliases(ingredients.get(k)).contains(name)).findFirst();
      if (name.isEmpty() || found.isEmpty()) {
        return false;
      }
      rest.remove(found.get());
    }
    return true;
  }

  private static boolean sameAmounts(List<Strength> left, List<Strength> right) {
    var rest = new ArrayList<>(right);
    return left.size() == right.size() && left.stream().allMatch(rest::remove);
  }

  private static Written parse(String prescribed) {
    String text = fold(prescribed);
    var inside = new ArrayList<String>();
    var groups = PARENTHESES.matcher(text);
    while (groups.find()) {
      inside.add(groups.group(1));
    }
    String outside = withoutParentheses(text);
    var strengths = strengths(outside);
    if (strengths.isEmpty() && !STRENGTH.matcher(outside).find()) {
      strengths = strengths(String.join(" + ", inside));
    }
    var amounts = strengths;
    var brands = (inside.isEmpty() ? Stream.of(outside) : inside.stream())
        .map(name -> brand(name, amounts)).filter(name -> !name.isEmpty()).collect(Collectors.toSet());
    return new Written(splitIngredients(outside), brands, amounts, !inside.isEmpty());
  }

  private static List<String> splitIngredients(String text) {
    return Arrays.stream(SEPARATORS.split(STRENGTH.matcher(text).replaceAll(" + ")))
        .map(String::strip).filter(part -> part.chars().anyMatch(Character::isLetter)).toList();
  }

  private static List<Strength> strengths(String text) {
    var found = new ArrayList<Strength>();
    Matcher match = STRENGTH.matcher(text);
    while (match.find()) {
      boolean perVolume = match.group().endsWith("ml");
      if (AMBIGUOUS.matcher(match.group(1)).matches()) {
        return List.of();
      }
      BigDecimal amount = number(match.group(1));
      String unit = match.group(2);
      switch (unit) {
        case "g" -> amount = amount.movePointRight(3);
        case "mcg", "µg", "μg", "ug" -> amount = amount.movePointLeft(3);
        default -> { }
      }
      unit = switch (unit) {
        case "iu", "ui" -> "iu";
        case "%" -> "%";
        default -> "mg";
      };
      BigDecimal volume = !perVolume ? null : match.group(3) == null ? BigDecimal.ONE : number(match.group(3));
      found.add(new Strength(plain(amount), unit, volume));
    }
    return found;
  }

  /** Hàm lượng của một hoạt chất trong danh mục, hoặc null khi thiếu hay ghi nhiều giá trị. */
  private static Strength single(String text) {
    if (text == null) {
      return null;
    }
    var found = strengths(withoutParentheses(fold(text)));
    return found.size() == 1 ? found.getFirst() : null;
  }

  private static BigDecimal number(String text) {
    return plain(new BigDecimal(text.replace(',', '.')));
  }

  private static BigDecimal plain(BigDecimal value) {
    return value.signum() == 0 ? BigDecimal.ZERO : new BigDecimal(value.stripTrailingZeros().toPlainString());
  }

  private static String withoutParentheses(String text) {
    String before;
    String after = text;
    do {
      before = after;
      after = PARENTHESES.matcher(before).replaceAll(" ");
    } while (!after.equals(before));
    return after;
  }

  /** Tên viết liền, bỏ hàm lượng và số trùng hàm lượng: "Moxy 500", "MOXY 500mg" đều thành "moxy". */
  private static String brand(String name, List<Strength> strengths) {
    return words(STRENGTH.matcher(withoutParentheses(fold(name))).replaceAll(" "))
        .filter(word -> !repeatsStrength(word, strengths)).collect(Collectors.joining());
  }

  private static boolean repeatsStrength(String word, List<Strength> strengths) {
    return Character.isDigit(word.charAt(0)) && strengths.stream().anyMatch(s -> s.amount().equals(number(word)));
  }

  private static Set<String> aliases(Ingredient ingredient) {
    return Stream.of(ingredient.name(), ingredient.internationalName()).filter(Objects::nonNull).map(MedicineMatcher::fold)
        .flatMap(name -> Stream.concat(Stream.of(withoutParentheses(name)),
            PARENTHESES.matcher(name).results().map(group -> group.group(1))))
        .map(name -> canonical(name, List.of())).filter(name -> !name.isEmpty()).collect(Collectors.toSet());
  }

  /** Cách viết chung của tên hoạt chất: Amoxicilin và Amoxicillin, Cetirizin và Cetirizine, Azitromycin và Azithromycin. */
  private static String canonical(String name, List<Strength> strengths) {
    return words(name).filter(word -> !repeatsStrength(word, strengths)).map(word -> word.replace("ph", "f").replace("th", "t").replace("chl", "cl").replace('y', 'i')
            .replaceAll("([a-z])\\1+", "$1").replaceAll("(?<=[a-z]{3})e$", ""))
        .sorted().collect(Collectors.joining());
  }

  private static Stream<String> words(String text) {
    return Pattern.compile(NUMBER + "|[a-z]+").matcher(text).results().map(found -> found.group())
        .filter(word -> !NOISE.contains(word));
  }

  private static String fold(String text) {
    return Normalizer.normalize(text, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT).replace('đ', 'd');
  }

  private static boolean plainTablet(String dosageForm) {
    String form = dosageForm == null ? "" : fold(dosageForm);
    return form.startsWith("vien") && !form.contains("phong thich") && !form.contains("dat ");
  }
}
