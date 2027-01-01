package com.team.health;

import static org.assertj.core.api.Assertions.assertThat;

import com.team.health.catalog.domain.MedicineMatcher;
import com.team.health.catalog.domain.MedicineMatcher.Candidate;
import com.team.health.catalog.domain.MedicineMatcher.Ingredient;
import com.team.health.catalog.domain.MedicineMatcher.Match;
import com.team.health.catalog.domain.MedicineMatcher.Suggestion;
import java.util.List;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

class MedicineMatcherTest {
  /** Trích tên, hoạt chất và hàm lượng từ danh mục DAV mẫu. */
  private static final List<Candidate<String>> CATALOG = List.of(
      medicine("Amoxicillin 1000mg", "Viên nén phân tán", "Amoxicillin", "1000mg"),
      medicine("Atoksilin 250mg/5ml", "Bột pha hỗn dịch uống", "Amoxicillin", "250mg/5ml"),
      medicine("Brumox-250", "Viên nang cứng", "Amoxicillin", "250mg"),
      medicine("Moxy 500", "Viên nang cứng", "Amoxicillin", "500mg"),
      medicine("EU-Para 500mg Tablet", "Viên nén không bao", "Paracetamol", "500mg"),
      medicine("Paramol 650", "Viên nén", "Paracetamol", "650mg"),
      medicine("H-Inzole", "Viên nang cứng", "Omeprazole", "20mg"),
      medicine("ESORAGIM 20", "Viên nang cứng", "Esomeprazole", "20 mg"),
      medicine("Cetizin-LTF", "Viên nén bao phim", "Cetirizine", "10mg"),
      medicine("SK-Cetri", "Dung dịch uống", "Cetirizine", "1mg/ml"),
      medicine("Avirex", "Viên nén bao phim", "Azithromycin", "500mg"),
      medicine("Gluphakaps 500 mg", "Viên nén bao phim", "Metformin", "500mg"),
      medicine("Metg–SR 500", "Viên nén phóng thích kéo dài", "Metformin", "500mg"),
      medicine("Cixtor", "Sirô", "Acid ascorbic (Vitamin C)", "100mg/5ml"),
      medicine("Vaco Vitamin C500", "Viên nén bao phim", "Acid ascorbic (Vitamin C)", "500mg"),
      medicine("Dr.Ophtic", "Dung dịch thuốc nhỏ mắt", "Natri clorid", "0,9 % (w/v)"),
      medicine("Ventolin 100", "Thuốc hít", "Salbutamol", "100µg (mcg)"),
      new Candidate<>("Hangitor plus", "Hangitor plus", "Viên nén",
          List.of(new Ingredient("Hydrochlorothiazide", null, "12,5mg"), new Ingredient("Telmisartan", null, "40mg"))),
      medicine("Chưa rõ hàm lượng", "Viên nén", "Ibuprofen", null));

  @ParameterizedTest
  @CsvSource(delimiter = '|', value = {
      "Amoxicilin (Fabamox 500) 500mg | Moxy 500",
      "FABAMOX (Amoxicilin) 250mg | ",
      "Paracetamol (Partamol Tab.) 500mg | EU-Para 500mg Tablet",
      "Omeprazol (Kagasdine) 20mg | H-Inzole",
      "Cetirizin 10mg | Cetizin-LTF",
      "azitromycin 0,5g | Avirex",
      "Natri clorid 0,9% | Dr.Ophtic",
      "Salbutamol 0,1mg | Ventolin 100",
      "Acid ascorbic 500mg | Vaco Vitamin C500",
      "Vitamin C 500mg | Vaco Vitamin C500",
      "Hydroclorothiazid + Telmisartan (Khác) 12.5mg + 40mg | Hangitor plus"})
  void suggestsSameIngredientAndStrength(String prescribed, String expected) {
    var found = suggest(prescribed);
    assertThat(names(found)).containsExactlyElementsOf(expected == null ? List.of() : List.of(expected));
    assertThat(found).extracting(Suggestion::match).allMatch(match -> match == Match.CUNG_HOAT_CHAT);
  }

  @ParameterizedTest
  @CsvSource(delimiter = '|', value = {
      "Amoxicilin (Moxy 500) 500mg | Moxy 500",
      "MOXY 500 500mg | Moxy 500",
      "eu para 500 mg | EU-Para 500mg Tablet",
      "HANGITOR PLUS 40mg+12,5mg | Hangitor plus",
      "Telmisartan % hydroclorothiazid (Hangitor plus) 40mg+12,5mg | Hangitor plus"})
  void recognizesMedicineName(String prescribed, String expected) {
    assertThat(suggest(prescribed).getFirst()).isEqualTo(new Suggestion<>(expected, Match.DUNG_TEN_THUOC));
  }

  @ParameterizedTest
  @ValueSource(strings = {
      "INBACID 10 10mg", "SAVI PROLOL 5 5mg", "Đinh lăng, bạch quả (Hoạt huyết dưỡng não) 150mg+20mg",
      "Amoxicilin (Moxy 500) 875mg", "Paracetamol 325mg", "Esomeprazol 40mg",
      "Cefixim (Moxy 500) 500mg", "Hydroclorothiazid + Telmisartan 40mg + 12,5mg", "Hydroclorothiazid 12,5mg",
      "Salbutamol 100mg", "Amoxicilin 250mg/ml", "Ibuprofen 400mg",
      "Amoxicilin", "Paracetamol 1.000mg", "500mg", "()", "???"})
  void suggestsNothingWhenUnsure(String prescribed) {
    assertThat(suggest(prescribed)).isEmpty();
  }

  @Test
  void keepsOmeprazoleApartFromEsomeprazole() {
    assertThat(names(suggest("Omeprazol 20mg"))).containsExactly("H-Inzole");
    assertThat(names(suggest("Esomeprazol 20mg"))).containsExactly("ESORAGIM 20");
  }

  @Test
  void listsPlainTabletsBeforeExtendedRelease() {
    assertThat(names(suggest("METFORMIN 500 500mg"))).containsExactly("Gluphakaps 500 mg", "Metg–SR 500");
  }

  @Test
  void returnsAtMostFiveWithExactNameFirst() {
    var many = new java.util.ArrayList<>(IntStream.range(0, 9)
        .mapToObj(i -> medicine("Biệt dược " + (char) ('A' + i), "Viên nén", "Loratadine", "10mg")).toList());
    many.add(medicine("Zlor", "Sirô", "Loratadine", "10mg"));
    var found = MedicineMatcher.suggest("Loratadin (Zlor) 10mg", many, 5);
    assertThat(found).hasSize(5);
    assertThat(found.getFirst()).isEqualTo(new Suggestion<>("Zlor", Match.DUNG_TEN_THUOC));
  }

  private static List<Suggestion<String>> suggest(String prescribed) {
    return MedicineMatcher.suggest(prescribed, CATALOG, 5);
  }

  private static List<String> names(List<Suggestion<String>> found) {
    return found.stream().map(Suggestion::medicine).toList();
  }

  private static Candidate<String> medicine(String name, String form, String ingredient, String strength) {
    return new Candidate<>(name, name, form, List.of(new Ingredient(ingredient, null, strength)));
  }
}
