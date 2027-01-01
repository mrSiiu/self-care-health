package com.team.health;

import static org.assertj.core.api.Assertions.assertThat;

import io.micrometer.core.instrument.MeterRegistry;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;

class InfrastructureTest extends DatabaseIntegrationTest {
  @Autowired JdbcTemplate db;
  @Autowired TestRestTemplate http;
  @Autowired MeterRegistry meters;

  @Test
  @DisplayName("Migrations V1 through V12 succeed on empty PostgreSQL 16 and create 44 tables")
  void migrationsCreateExpectedTables() {
    assertThat(db.queryForObject("SHOW server_version", String.class)).startsWith("16");
    assertThat(db.queryForList(
            "SELECT version FROM flyway_schema_history WHERE success ORDER BY installed_rank", String.class))
        .containsExactly("1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12");
    List<String> tables = db.queryForList(
        "SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> 'flyway_schema_history'",
        String.class);
    assertThat(tables).containsExactlyInAnyOrder(
        // V1
        "nguoi_dung", "hoat_chat", "thuoc", "thuoc_hoat_chat", "nha_thuoc", "ton_kho", "don_thuoc",
        "dong_don_thuoc", "dat_thuoc", "dong_dat_thuoc", "lich_uong", "lieu_uong", "chia_se_bac_si",
        "nhat_ky_truy_cap",
        // V2
        "refresh_token", "di_ung_hoat_chat", "tu_thuoc", "xuat_lo", "thong_bao",
        // V3
        "token_tai_khoan", "chung_chi_hanh_nghe", "tu_van", "tin_nhan_tu_van", "nguoi_than",
        "phan_anh_thuoc", "loi_dan", "the_khan_cap", "mo_hinh_ai", "cau_hinh", "phien_hoi_dap",
        "don_vi_ban", "dong_gio_thuoc", "su_kien_mua_thuoc", "de_xuat_giu_thuoc",
        "quyen_chi_nhanh", "lien_he_da_xac_minh", "dong_y_ho_tro_chi_nhanh", "thu_tien_dat_thuoc",
        "chuyen_lo_noi_bo", "de_xuat_dat_ho", "dong_de_xuat_dat_ho", "hoa_don_dien_tu",
        "dia_chi_giao_hang", "lich_tai_kham_ca_nhan")
        .hasSize(44);
  }

  @Test
  @DisplayName("GET /api/v1/health returns UP without leaking details")
  void healthEndpointReturnsUpWithoutDetails() {
    var res = http.getForEntity("/api/v1/health", String.class);
    assertThat(res.getStatusCode().value()).isEqualTo(200);
    assertThat(res.getBody()).contains("\"status\":\"UP\"").doesNotContain("components");
  }

  @Test
  void correlatesPrivateResponsesAndKeepsMetricsOffPublicHttp() {
    HttpHeaders suppliedHeaders = new HttpHeaders();
    String suppliedId = "client-supplied-demo";
    suppliedHeaders.set("X-Request-Id", suppliedId);
    var first = http.exchange("/api/v1/me/orders", HttpMethod.GET, new HttpEntity<>(suppliedHeaders), String.class);
    var second = http.getForEntity("/api/v1/me/orders", String.class);

    assertThat(first.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    assertThat(first.getHeaders().getCacheControl()).isEqualTo("no-store");
    String firstId = first.getHeaders().getFirst("X-Request-Id");
    String secondId = second.getHeaders().getFirst("X-Request-Id");
    assertThat(UUID.fromString(firstId)).isNotEqualTo(UUID.fromString(secondId));
    assertThat(http.getForEntity("/api/v1/metrics", String.class).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    assertThat(meters.find("http.server.requests").tags("uri", "/api/v1/me/orders", "status", "401").timer())
        .isNotNull();
  }
}
