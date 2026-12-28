package com.team.health;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

@AnalyzeClasses(packagesOf = HealthApplication.class, importOptions = ImportOption.DoNotIncludeTests.class)
class ModuleBoundariesTest {
  @ArchTest
  static final ArchRule modulesHaveNoCycle = slices().matching("com.team.health.(*)..").should().beFreeOfCycles();

  @ArchTest
  static final ArchRule applicationOnlyUsesPorts = noClasses()
      .that().resideInAPackage("..application..")
      .should().dependOnClassesThat().resideInAnyPackage("..adapter..", "org.springframework.jdbc..",
          "org.springframework.web..", "org.springframework.http..", "io.minio..", "java.sql..", "jakarta.servlet..");

  @ArchTest
  static final ArchRule domainIsFrameworkIndependent = noClasses()
      .that().resideInAPackage("..domain..")
      .should().dependOnClassesThat().resideInAnyPackage("..application..", "..adapter..",
          "org.springframework..", "jakarta..", "io.minio..", "java.sql..");

  @ArchTest
  static final ArchRule webDoesNotBypassUseCases = noClasses()
      .that().resideInAPackage("..adapter.web..")
      .should().dependOnClassesThat().resideInAnyPackage("..adapter.persistence..", "..adapter.integration..",
          "org.springframework.jdbc..", "io.minio..", "java.sql..");
}
