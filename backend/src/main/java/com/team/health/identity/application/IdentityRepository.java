package com.team.health.identity.application;

import com.team.health.identity.application.Identity.*;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface IdentityRepository {
  Actor register(String email, String passwordHash, String name);

  Optional<Account> findAccount(String email);

  boolean saveSession(UUID id, String tokenHash);

  void revokeSession(String tokenHash);

  Optional<Actor> findActor(String tokenHash);

  List<UserSummary> listUsers(long offset);

  boolean setLocked(UUID id, boolean locked);

  void revokeUserSessions(UUID id);
}
