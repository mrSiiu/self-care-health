package com.team.health.staff.adapter.web;

import com.team.health.identity.application.Identity;
import com.team.health.identity.application.BranchAccess;
import com.team.health.identity.application.BranchAccess.Capability;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
class StaffAccessController {
  private static final String AUTH = "Authorization";
  private final Identity identity;
  private final BranchAccess access;

  StaffAccessController(Identity identity, BranchAccess access) {
    this.identity = identity;
    this.access = access;
  }

  @PutMapping("/admin/branches/{branch}/staff/{staff}/capabilities/{capability}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void grant(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID branch,
             @PathVariable UUID staff, @PathVariable Capability capability) {
    identity.require(auth, "ADMIN");
    access.grant(staff, branch, capability);
  }

  @DeleteMapping("/admin/branches/{branch}/staff/{staff}/capabilities/{capability}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void revoke(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID branch,
              @PathVariable UUID staff, @PathVariable Capability capability) {
    identity.require(auth, "ADMIN");
    access.revoke(staff, branch, capability);
  }

  @PutMapping("/admin/customers/{customer}/verified-phone")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void confirmPhone(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID customer,
                    @Valid @RequestBody Phone input) {
    access.confirmPhone(identity.require(auth, "ADMIN").id(), customer, input.phone());
  }

  @PutMapping("/me/branch-assistance/{branch}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void allow(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID branch) {
    access.allowAssistance(identity.require(auth, "NGUOI_DUNG").id(), branch);
  }

  @DeleteMapping("/me/branch-assistance/{branch}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void disallow(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID branch) {
    access.revokeAssistance(identity.require(auth, "NGUOI_DUNG").id(), branch);
  }

  record Phone(@NotBlank @Pattern(regexp = "[+][1-9][0-9]{7,14}") String phone) {}
}
