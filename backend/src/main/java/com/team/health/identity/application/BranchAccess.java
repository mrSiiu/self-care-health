package com.team.health.identity.application;

import static com.team.health.shared.BusinessException.missing;

import com.team.health.shared.BusinessException;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BranchAccess {
  public enum Capability { LOOKUP, ASSIST, COUNTER, TRANSFER, INVOICE }

  private final BranchAccessRepository repository;

  BranchAccess(BranchAccessRepository repository) {
    this.repository = repository;
  }

  public void require(UUID staff, UUID branch, Capability capability) {
    if (!repository.allowed(staff, branch, capability)) {
      throw new BusinessException(BusinessException.Kind.FORBIDDEN, "Tài khoản chưa có quyền thao tác tại chi nhánh.");
    }
  }

  @Transactional
  public void grant(UUID staff, UUID branch, Capability capability) {
    if (!repository.grant(staff, branch, capability)) {
      throw missing();
    }
  }

  public void revoke(UUID staff, UUID branch, Capability capability) {
    repository.revoke(staff, branch, capability);
  }

  public void confirmPhone(UUID admin, UUID customer, String phone) {
    if (!repository.confirmPhone(admin, customer, phone)) {
      throw missing();
    }
  }

  public void allowAssistance(UUID customer, UUID branch) {
    if (!repository.allowAssistance(customer, branch)) {
      throw missing();
    }
  }

  public void revokeAssistance(UUID customer, UUID branch) {
    repository.revokeAssistance(customer, branch);
  }
}
