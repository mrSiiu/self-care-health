package com.team.health.identity.application;

public interface PasswordHasher {
  String encode(String password);

  boolean matches(String password, String hash);
}
