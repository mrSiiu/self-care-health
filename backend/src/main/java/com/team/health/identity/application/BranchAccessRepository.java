package com.team.health.identity.application;

import com.team.health.identity.application.BranchAccess.Capability;
import java.util.UUID;

public interface BranchAccessRepository {
  boolean allowed(UUID staff, UUID branch, Capability capability);
  boolean grant(UUID staff, UUID branch, Capability capability);
  void revoke(UUID staff, UUID branch, Capability capability);
  boolean confirmPhone(UUID admin, UUID customer, String phone);
  boolean allowAssistance(UUID customer, UUID branch);
  void revokeAssistance(UUID customer, UUID branch);
}
