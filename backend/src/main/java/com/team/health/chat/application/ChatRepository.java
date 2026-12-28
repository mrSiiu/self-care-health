package com.team.health.chat.application;

import com.team.health.chat.application.ChatService.*;
import java.util.Optional;
import java.util.UUID;

public interface ChatRepository {
  Session create(UUID user);

  int saveTurn(UUID user, UUID id, int version, Intake.Turn content);

  Session markHandedOff(UUID id, UUID consultation);

  Optional<Snapshot> findOwned(UUID user, UUID id, boolean lock);
}
