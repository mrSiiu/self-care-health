package com.team.health.identity.application;

import static com.team.health.shared.BusinessException.badRequest;

import com.team.health.shared.BusinessException;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class Identity {
  private final IdentityRepository repository;
  private final PasswordHasher passwords;
  private final SecureRandom random = new SecureRandom();
  private final String dummyHash;

  Identity(IdentityRepository repository, PasswordHasher passwords) {
    this.repository = repository;
    this.passwords = passwords;
    this.dummyHash = passwords.encode(UUID.randomUUID().toString());
  }

  public Actor register(Registration input) {
    checkPasswordLength(input.password());
    return repository.register(normalizeEmail(input.email()), passwords.encode(input.password()), input.name().strip());
  }

  public Session login(Credentials input) {
    checkPasswordLength(input.password());
    var account = repository.findAccount(normalizeEmail(input.email()));
    boolean matches = passwords.matches(input.password(), account.map(Account::passwordHash).orElse(dummyHash));
    if (!matches || account.isEmpty()) {
      throw unauthorized();
    }
    var user = account.get();
    byte[] bytes = new byte[32];
    random.nextBytes(bytes);
    String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    if (!repository.saveSession(user.id(), hash(token))) {
      throw unauthorized();
    }
    return new Session(token, 3600, new Actor(user.id(), user.role(), user.verified()));
  }

  public void logout(String authorization) {
    repository.revokeSession(tokenHash(authorization));
  }

  public Actor require(String authorization, String role) {
    var actor = require(authorization);
    if (!role.equals(actor.role()) || (("DUOC_SI".equals(role) || "BAC_SI".equals(role)) && !actor.verified())) {
      throw new BusinessException(BusinessException.Kind.FORBIDDEN, "Tài khoản không có quyền thực hiện.");
    }
    return actor;
  }

  public List<UserSummary> listUsers(int page) {
    if (page < 0) {
      throw badRequest("Số trang không hợp lệ.");
    }
    return repository.listUsers((long) page * 24);
  }

  @Transactional
  public void setLocked(UUID id, boolean locked) {
    if (!repository.setLocked(id, locked)) {
      throw BusinessException.missing();
    }
    if (locked) {
      repository.revokeUserSessions(id);
    }
  }

  public record UserSummary(UUID id, String name, String email, String role, boolean verified, boolean locked) {}

  public Actor require(String authorization) {
    return repository.findActor(tokenHash(authorization)).orElseThrow(Identity::unauthorized);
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

  private static BusinessException unauthorized() {
    return new BusinessException(BusinessException.Kind.UNAUTHENTICATED, "Thông tin đăng nhập hoặc phiên không hợp lệ.");
  }

  public record Registration(@Email @NotBlank @Size(max = 255) String email,
                      @NotBlank @Size(min = 8, max = 72) String password,
                      @NotBlank @Size(max = 100) String name) {}
  public record Credentials(@Email @NotBlank @Size(max = 255) String email,
                     @NotBlank @Size(max = 72) String password) {}
  public record Account(UUID id, String passwordHash, String role, boolean verified) {}
  public record Actor(UUID id, String role, boolean verified) {}
  public record Session(String token, int expiresIn, Actor user) {}
}
