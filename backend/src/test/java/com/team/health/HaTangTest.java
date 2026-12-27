package com.team.health;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.jdbc.core.JdbcTemplate;

class HaTangTest extends CoSoDuLieuTest {
  @Autowired JdbcTemplate db;
  @Autowired TestRestTemplate http;

  @Test
  @DisplayName("V1 đến V6 chạy thành công trên PostgreSQL 16 trống và tạo đúng 30 bảng")
  void du30Bang() {
    assertThat(db.queryForObject("SHOW server_version", String.class)).startsWith("16");
    assertThat(db.queryForList(
            "SELECT version FROM flyway_schema_history WHERE success ORDER BY installed_rank", String.class))
        .containsExactly("1", "2", "3", "4", "5", "6");
    List<String> bang = db.queryForList(
        "SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> 'flyway_schema_history'",
        String.class);
    assertThat(bang).containsExactlyInAnyOrder(
        // V1
        "nguoi_dung", "hoat_chat", "thuoc", "thuoc_hoat_chat", "nha_thuoc", "ton_kho", "don_thuoc",
        "dong_don_thuoc", "dat_thuoc", "dong_dat_thuoc", "lich_uong", "lieu_uong", "chia_se_bac_si",
        "nhat_ky_truy_cap",
        // V2
        "refresh_token", "di_ung_hoat_chat", "tu_thuoc", "xuat_lo", "thong_bao",
        // V3
        "token_tai_khoan", "chung_chi_hanh_nghe", "tu_van", "tin_nhan_tu_van", "nguoi_than",
        "phan_anh_thuoc", "loi_dan", "the_khan_cap", "mo_hinh_ai", "cau_hinh", "phien_hoi_dap")
        .hasSize(30);
  }

  @Test
  @DisplayName("GET /api/v1/health trả UP và không lộ chi tiết")
  void kiemTraSucKhoe() {
    var res = http.getForEntity("/api/v1/health", String.class);
    assertThat(res.getStatusCode().value()).isEqualTo(200);
    assertThat(res.getBody()).contains("\"status\":\"UP\"").doesNotContain("components");
  }
}
