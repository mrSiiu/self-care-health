package com.team.health;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;

/** Starts the backend against a clean PostgreSQL 16 instance where Flyway runs all migrations. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
abstract class DatabaseIntegrationTest {
  private static PostgreSQLContainer<?> postgres;

  @DynamicPropertySource
  static synchronized void postgresProperties(DynamicPropertyRegistry registry) {
    String testUrl = System.getenv("TEST_POSTGRES_URL");
    if (testUrl != null && !testUrl.isBlank()) {
      registry.add("spring.datasource.url", () -> testUrl);
      registry.add("spring.datasource.username", () -> System.getenv("TEST_POSTGRES_USER"));
      registry.add("spring.datasource.password", () -> System.getenv("TEST_POSTGRES_PASSWORD"));
      return;
    }
    if (postgres == null) {
      postgres = new PostgreSQLContainer<>("postgres:16-alpine");
      postgres.start();
    }
    registry.add("spring.datasource.url", postgres::getJdbcUrl);
    registry.add("spring.datasource.username", postgres::getUsername);
    registry.add("spring.datasource.password", postgres::getPassword);
  }
}
