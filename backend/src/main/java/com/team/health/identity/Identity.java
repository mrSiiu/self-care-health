package com.team.health.identity;

import static com.team.health.shared.ApiErrors.badRequest;
import static com.team.health.shared.ApiErrors.conflict;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.UUID;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/auth")
public class Identity {
  private final JdbcClient db;
  private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder();
  private final SecureRandom random = new SecureRandom();
  private final String dummyHash = passwords.encode(UUID.randomUUID().toString());

  Identity(JdbcClient db) {
    this.db = db;
  }

  @PostMapping("/register")
  @ResponseStatus(HttpStatus.CREATED)
  Actor register(@RequestBody @Valid Registration input) {
    checkPasswordLength(input.password());
    try {
      return db.sql("""
          INSERT INTO nguoi_dung(email, mat_khau_bam, ho_ten)
          VALUES (:email, :hash, :name) RETURNING id, vai_tro AS role, da_xac_minh AS verified
          """).param("email", normalizeEmail(input.email())).param("hash", passwords.encode(input.password()))
          .param("name", input.name().strip()).query(Actor.class).single();
    } catch (DuplicateKeyException e) {
      throw conflict("Email đã được đăng ký.");
    }
  }

  @PostMapping("/login")
  Session login(@RequestBody @Valid Credentials input) {
    checkPasswordLength(input.password());
    var account = db.sql("""
        SELECT id, mat_khau_bam AS password_hash, vai_tro AS role, da_xac_minh AS verified
        FROM nguoi_dung WHERE lower(email) = :email
        """).param("email", normalizeEmail(input.email())).query(Account.class).optional();
    boolean matches = passwords.matches(input.password(), account.map(Account::passwordHash).orElse(dummyHash));
    if (!matches || account.isEmpty()) {
      throw unauthorized();
    }
    var user = account.get();
    byte[] bytes = new byte[32];
    random.nextBytes(bytes);
    String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    db.sql("""
        INSERT INTO refresh_token(nguoi_dung_id, token_hash, het_han_luc)
        VALUES (:id, :hash, now() + interval '1 hour')
        """).param("id", user.id()).param("hash", hash(token)).update();
    return new Session(token, 3600, new Actor(user.id(), user.role(), user.verified()));
  }

  @PostMapping("/logout")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void logout(@RequestHeader(value = "Authorization", required = false) String authorization) {
    db.sql("UPDATE refresh_token SET thu_hoi_luc = now() WHERE token_hash = :hash AND thu_hoi_luc IS NULL")
        .param("hash", tokenHash(authorization)).update();
  }

  public Actor require(String authorization, String role) {
    var actor = db.sql("""
        SELECT n.id, n.vai_tro AS role, n.da_xac_minh AS verified
        FROM refresh_token s JOIN nguoi_dung n ON n.id = s.nguoi_dung_id
        WHERE s.token_hash = :hash AND s.thu_hoi_luc IS NULL AND s.het_han_luc > now()
        """).param("hash", tokenHash(authorization)).query(Actor.class).optional()
        .orElseThrow(Identity::unauthorized);
    if (!role.equals(actor.role()) || ("DUOC_SI".equals(role) && !actor.verified())) {
      throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tài khoản không có quyền thực hiện.");
    }
    return actor;
  }

  private static String tokenHash(String value) {
    if (value == null || !value.matches("Bearer [A-Za-z0-9_-]{43}")) {
      throw unauthorized();
    }
    return hash(value.substring(7));
  }

  private static String hash(String value) {
    try {
      return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
          .digest(value.getBytes(StandardCharsets.US_ASCII)));
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException("SHA-256 unavailable", e);
    }
  }

  private static String normalizeEmail(String email) {
    return email.strip().toLowerCase(Locale.ROOT);
  }

  private static void checkPasswordLength(String password) {
    if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
      throw badRequest("Mật khẩu vượt quá 72 byte.");
    }
  }

  private static ResponseStatusException unauthorized() {
    return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Thông tin đăng nhập hoặc phiên không hợp lệ.");
  }

  record Registration(@Email @NotBlank @Size(max = 255) String email,
                      @NotBlank @Size(min = 8, max = 72) String password,
                      @NotBlank @Size(max = 100) String name) {}
  record Credentials(@Email @NotBlank @Size(max = 255) String email,
                     @NotBlank @Size(max = 72) String password) {}
  record Account(UUID id, String passwordHash, String role, boolean verified) {}
  public record Actor(UUID id, String role, boolean verified) {}
  record Session(String token, int expiresIn, Actor user) {}
}
