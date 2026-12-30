package com.team.health.staff.application;

import static com.team.health.shared.BusinessException.*;

import com.team.health.identity.application.BranchAccess;
import com.team.health.identity.application.BranchAccess.Capability;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CounterService {
  private final BranchAccess access;
  private final CounterRepository repository;

  CounterService(BranchAccess access, CounterRepository repository) {
    this.access = access;
    this.repository = repository;
  }

  @Transactional
  public CustomerOrders lookup(UUID staff, UUID branch, String phone) {
    access.require(staff, branch, Capability.LOOKUP);
    var customer = repository.findByPhone(branch, phone).orElseThrow(() -> missing());
    repository.audit(staff, customer.id());
    return new CustomerOrders(customer, repository.pastOrders(branch, customer.id()));
  }

  @Transactional
  public Receipt record(UUID staff, UUID branch, UUID order, Payment input) {
    access.require(staff, branch, Capability.COUNTER);
    var sale = repository.lockSale(branch, order).orElseThrow(() -> missing());
    String reference = input.transferReference() == null ? null : input.transferReference().strip();
    if ((input.transfer().signum() > 0 && (reference == null || reference.isEmpty()))
        || (input.transfer().signum() == 0 && reference != null)) {
      throw badRequest("Chỉ khoản chuyển khoản cần mã đối soát.");
    }
    var existing = repository.findReceipt(order);
    if (existing.isPresent()) {
      var receipt = existing.get();
      if (receipt.cash().compareTo(input.cash()) == 0 && receipt.transfer().compareTo(input.transfer()) == 0
          && Objects.equals(receipt.transferReference(), reference)) {
        return receipt;
      }
      throw conflict("Đơn đã có phiếu thu. Cần xử lý sai lệch qua quy trình đối soát.");
    }
    if (!"HOAN_TAT".equals(sale.status()) || sale.total() == null) {
      throw conflict("Chỉ ghi nhận phiếu thu cho đơn đã hoàn tất và có tổng tiền.");
    }
    if (input.cash().add(input.transfer()).compareTo(sale.total()) != 0) {
      throw conflict("Tổng xác nhận thu không khớp với tổng tiền của đơn.");
    }
    return repository.record(staff, branch, order, new Payment(input.cash(), input.transfer(), reference));
  }

  @Transactional(isolation = Isolation.REPEATABLE_READ)
  public Shift shift(UUID staff, UUID branch, OffsetDateTime from, OffsetDateTime to, int page) {
    access.require(staff, branch, Capability.COUNTER);
    if (!to.isAfter(from) || Duration.between(from, to).compareTo(Duration.ofDays(1)) > 0 || page < 0) {
      throw badRequest("Khoảng tổng kết phải lớn hơn 0, tối đa 24 giờ và trang phải hợp lệ.");
    }
    return new Shift(branch, from, to, repository.shiftTotals(branch, from, to),
        repository.shiftEntries(branch, from, to, page * 50L));
  }

  public record Customer(UUID id, String name, String maskedPhone) {}
  public record PastOrder(UUID id, OffsetDateTime createdAt, String status, BigDecimal total, List<String> products) {}
  public record CustomerOrders(Customer customer, List<PastOrder> orders) {}
  public record Sale(String status, BigDecimal total) {}
  public record Payment(@NotNull @PositiveOrZero @Digits(integer = 12, fraction = 0) BigDecimal cash,
                        @NotNull @PositiveOrZero @Digits(integer = 12, fraction = 0) BigDecimal transfer,
                        @Size(max = 80) String transferReference) {}
  public record Receipt(UUID id, UUID orderId, BigDecimal cash, BigDecimal transfer, String transferReference,
                        OffsetDateTime collectedAt) {}
  public record ShiftEntry(UUID id, UUID orderId, BigDecimal cash, BigDecimal transfer, OffsetDateTime collectedAt) {}
  public record ShiftTotals(BigDecimal cash, BigDecimal transfer, BigDecimal total, long receipts) {}
  public record Shift(UUID branchId, OffsetDateTime from, OffsetDateTime to, ShiftTotals totals, List<ShiftEntry> entries) {}
}
