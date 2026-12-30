package com.team.health.inventory.application;

import static com.team.health.shared.BusinessException.*;

import com.team.health.identity.application.BranchAccess;
import com.team.health.identity.application.BranchAccess.Capability;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TransferService {
  private final BranchAccess access;
  private final TransferRepository repository;

  TransferService(BranchAccess access, TransferRepository repository) {
    this.access = access;
    this.repository = repository;
  }

  @Transactional
  public Transfer create(UUID staff, UUID branch, UUID key, Draft input) {
    access.require(staff, branch, Capability.TRANSFER);
    if (branch.equals(input.destination())) {
      throw badRequest("Chi nhánh nhận phải khác chi nhánh gửi.");
    }
    var transfer = repository.byKey(staff, key);
    if (transfer.isEmpty()) {
      transfer = repository.create(staff, branch, key, input);
    }
    var current = transfer.orElseThrow(() -> missing());
    if (!current.source().equals(branch) || !current.destination().equals(input.destination())
        || !current.sourceLot().equals(input.sourceLot()) || current.quantity() != input.quantity()) {
      throw conflict("Khóa đã được dùng cho phiếu chuyển khác.");
    }
    return current;
  }

  @Transactional
  public List<Transfer> list(UUID staff, UUID branch, int page) {
    access.require(staff, branch, Capability.TRANSFER);
    if (page < 0) {
      throw badRequest("Số trang không hợp lệ.");
    }
    return repository.list(branch, page * 25L);
  }

  @Transactional
  public Transfer transition(UUID staff, UUID branch, UUID id, Transition input) {
    access.require(staff, branch, Capability.TRANSFER);
    var transfer = repository.find(branch, id, true).orElseThrow(() -> missing());
    if (input.target() == State.DRAFT) {
      throw badRequest("Phiếu chỉ bắt đầu ở trạng thái nháp.");
    }
    boolean receiver = input.target() == State.RECEIVED;
    if (!(receiver ? transfer.destination() : transfer.source()).equals(branch)) {
      throw missing();
    }
    if (receiver && (input.receivedQuantity() == null || input.receivedQuantity() != transfer.quantity())) {
      throw conflict("Lượng nhận phải khớp phiếu xuất. Phiếu còn đang chuyển để đối soát sai lệch.");
    }
    if (!receiver && input.receivedQuantity() != null) {
      throw badRequest("Chỉ bước nhận mới ghi số lượng thực nhận.");
    }
    if (transfer.status() == input.target()) {
      return transfer;
    }

    switch (input.target()) {
      case IN_TRANSIT -> {
        requireState(transfer, State.DRAFT);
        if (!repository.debit(transfer)) {
          throw conflict("Lô nguồn đã hết hạn hoặc không đủ tồn khả dụng để chuyển.");
        }
        repository.dispatched(id, staff);
      }
      case RECEIVED -> {
        requireState(transfer, State.IN_TRANSIT);
        if (!repository.credit(transfer)) {
          throw conflict("Lô đích có hạn dùng khác hoặc không còn đủ điều kiện nhận vào tồn bán.");
        }
        repository.received(id, staff);
      }
      case CANCELLED -> {
        requireState(transfer, State.DRAFT);
        repository.cancelled(id);
      }
      case DRAFT -> throw new IllegalStateException("Draft transition validated earlier");
    }
    return repository.find(branch, id, false).orElseThrow(() -> missing());
  }

  private void requireState(Transfer transfer, State required) {
    if (transfer.status() != required) {
      throw conflict("Trạng thái phiếu chuyển không cho phép thao tác này.");
    }
  }

  public enum State { DRAFT, IN_TRANSIT, RECEIVED, CANCELLED }
  public record Draft(@NotNull UUID destination, @NotNull UUID sourceLot, @NotNull @Positive Integer quantity) {}
  public record Transition(@NotNull State target, @Positive Integer receivedQuantity) {}
  public record Transfer(UUID id, UUID source, UUID destination, UUID sourceLot, UUID medicineId, String batch,
                         LocalDate expiresOn, int quantity, State status, OffsetDateTime createdAt,
                         OffsetDateTime dispatchedAt, OffsetDateTime receivedAt) {}
}
