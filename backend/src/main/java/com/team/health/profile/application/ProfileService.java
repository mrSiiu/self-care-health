package com.team.health.profile.application;

import static com.team.health.shared.BusinessException.*;

import jakarta.validation.constraints.*;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

@Service
public class ProfileService {
  private final ProfileRepository profiles;

  ProfileService(ProfileRepository profiles) {
    this.profiles = profiles;
  }

  public Profile get(UUID owner) {
    return profiles.find(owner).orElseThrow(() -> missing());
  }

  public Profile edit(UUID owner, Edit input) {
    if (!ZoneId.getAvailableZoneIds().contains(input.zone()) || !profiles.supportsZone(input.zone())) {
      throw badRequest("Múi giờ phải là tên IANA hợp lệ.");
    }
    return profiles.update(owner, input).orElseThrow(() -> missing());
  }

  public List<Allergy> allergies(UUID owner) {
    return profiles.allergies(owner);
  }

  public void setAllergy(UUID owner, UUID ingredient, String note) {
    if (!profiles.setAllergy(owner, ingredient, note)) {
      throw missing();
    }
  }

  public void removeAllergy(UUID owner, UUID ingredient) {
    profiles.removeAllergy(owner, ingredient);
  }

  public record Profile(String name, String email, String zone, String allergyNote, String conditions) {}
  public record Edit(@NotBlank @Size(max = 100) String name, @NotBlank @Size(max = 40) String zone,
              @Size(max = 2000) String allergyNote, @Size(max = 2000) String conditions) {}
  public record Allergy(UUID ingredientId, String ingredient, String note) {}
}
