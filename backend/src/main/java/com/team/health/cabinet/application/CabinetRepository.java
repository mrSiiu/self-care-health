package com.team.health.cabinet.application;

import com.team.health.cabinet.application.CabinetService.*;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CabinetRepository {
  List<Entry> list(UUID owner);
  List<Overlap> overlaps(UUID owner);
  Optional<UUID> add(UUID owner, NewEntry input);
  boolean update(UUID owner, UUID entry, Edit input);
  boolean remove(UUID owner, UUID entry);
}
