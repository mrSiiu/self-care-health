package com.team.health.profile.adapter.web;

import com.team.health.identity.application.Identity;
import com.team.health.profile.application.ProfileService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/me")
class ProfileController {
  private final Identity identity;
  private final ProfileService profiles;

  ProfileController(Identity identity, ProfileService profiles) {
    this.identity = identity;
    this.profiles = profiles;
  }

  @GetMapping("/profile")
  ProfileService.Profile get(@RequestHeader(value = "Authorization", required = false) String auth) {
    return profiles.get(identity.require(auth).id());
  }

  @PutMapping("/profile")
  ProfileService.Profile edit(@RequestHeader(value = "Authorization", required = false) String auth,
                              @Valid @RequestBody ProfileService.Edit input) {
    return profiles.edit(identity.require(auth).id(), input);
  }

  @GetMapping("/allergies")
  List<ProfileService.Allergy> allergies(@RequestHeader(value = "Authorization", required = false) String auth) {
    return profiles.allergies(owner(auth));
  }

  @PutMapping("/allergies/{ingredient}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void setAllergy(@RequestHeader(value = "Authorization", required = false) String auth,
                  @PathVariable UUID ingredient, @Valid @RequestBody Note input) {
    profiles.setAllergy(owner(auth), ingredient, input.note());
  }

  @DeleteMapping("/allergies/{ingredient}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void removeAllergy(@RequestHeader(value = "Authorization", required = false) String auth,
                     @PathVariable UUID ingredient) {
    profiles.removeAllergy(owner(auth), ingredient);
  }

  private UUID owner(String auth) {
    return identity.require(auth, "NGUOI_DUNG").id();
  }

  record Note(@Size(max = 255) String note) {}
}
