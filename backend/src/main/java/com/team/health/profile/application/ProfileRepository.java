package com.team.health.profile.application;

import com.team.health.profile.application.ProfileService.*;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProfileRepository {
  Optional<Profile> find(UUID owner);
  boolean supportsZone(String zone);
  Optional<Profile> update(UUID owner, Edit input);
  List<Allergy> allergies(UUID owner);
  boolean setAllergy(UUID owner, UUID ingredient, String note);
  void removeAllergy(UUID owner, UUID ingredient);
}
