package com.team.health.staff.application;

import static com.team.health.shared.BusinessException.*;

import com.team.health.identity.application.BranchAccess;
import com.team.health.identity.application.BranchAccess.Capability;
import com.team.health.order.application.OrderService;
import com.team.health.order.application.OrderService.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AssistedOrderService {
  private final BranchAccess access;
  private final CounterRepository customers;
  private final AssistedOrderRepository repository;
  private final OrderService orders;

  AssistedOrderService(BranchAccess access, CounterRepository customers, AssistedOrderRepository repository,
                       OrderService orders) {
    this.access = access;
    this.customers = customers;
    this.repository = repository;
    this.orders = orders;
  }

  @Transactional
  public Proposal propose(UUID staff, UUID branch, UUID key, Draft input) {
    access.require(staff, branch, Capability.ASSIST);
    if (!customers.lockConsent(branch, input.customerId())) {
      throw missing();
    }
    var existing = repository.byKey(staff, key);
    if (existing.isPresent()) {
      return replay(existing.get(), branch, input);
    }
    Quote quote = orders.quote(input.customerId(), input.prescriptionId(), input.approvedVersion(), branch, input.items());
    var created = repository.create(staff, branch, key, input, quote);
    if (created.isEmpty()) {
      return replay(repository.byKey(staff, key).orElseThrow(() -> missing()), branch, input);
    }
    repository.addItems(created.get().id(), input.items());
    return view(created.get());
  }

  public List<Proposal> list(UUID owner, int page) {
    if (page < 0) {
      throw badRequest("Số trang không hợp lệ.");
    }
    return repository.listOwned(owner, page * 25L).stream().map(this::view).toList();
  }

  @Transactional
  public OrderView accept(UUID owner, UUID id, Accept input) {
    var proposal = repository.findOwned(owner, id, true).orElseThrow(() -> missing());
    if (proposal.orderId() == null && !proposal.current()) {
      throw conflict("Đề xuất đã hết hiệu lực. Vui lòng yêu cầu dược sĩ xem lại.");
    }
    if (proposal.pickupOnly() && (input.receipt() != Receipt.TAI_QUAY || input.payment() != Payment.TAI_QUAY)) {
      throw conflict("Đề xuất này chỉ nhận và thanh toán tại quầy.");
    }
    var order = orders.create(owner, proposal.checkoutKey(), new Request(proposal.prescriptionId(), proposal.branchId(),
        input.receipt(), input.payment(), input.address(), repository.items(id), proposal.version(), proposal.total()));
    if (proposal.orderId() == null) {
      repository.linkOrder(id, order.id());
    }
    return order;
  }

  private Proposal replay(Header saved, UUID branch, Draft input) {
    var items = repository.items(saved.id());
    if (!saved.owner().equals(input.customerId()) || !saved.branchId().equals(branch)
        || !saved.prescriptionId().equals(input.prescriptionId()) || saved.version() != input.approvedVersion()
        || items.size() != input.items().size() || !new HashSet<>(items).equals(new HashSet<>(input.items()))) {
      throw conflict("Khóa đã được dùng cho đề xuất đặt thuốc khác.");
    }
    return view(saved, items);
  }

  private Proposal view(Header header) {
    return view(header, repository.items(header.id()));
  }

  private Proposal view(Header header, List<Item> items) {
    String status = header.orderId() != null ? "ACCEPTED" : header.current() ? "AVAILABLE" : "UNAVAILABLE";
    return new Proposal(header.id(), header.branchId(), header.prescriptionId(), header.version(), header.total(),
        header.pickupOnly(), status, header.orderId(), header.createdAt(), items);
  }

  public record Draft(@NotNull UUID customerId, @NotNull UUID prescriptionId, @NotNull @PositiveOrZero Integer approvedVersion,
                      @NotEmpty @Size(max = 50) List<@NotNull @Valid Item> items) {}
  public record Accept(@NotNull Receipt receipt, @NotNull Payment payment, @Size(max = 255) String address) {}
  public record Header(UUID id, UUID owner, UUID branchId, UUID prescriptionId, int version, BigDecimal total,
                       boolean pickupOnly, UUID checkoutKey, UUID orderId, OffsetDateTime createdAt, boolean current) {}
  public record Proposal(UUID id, UUID branchId, UUID prescriptionId, int approvedVersion, BigDecimal quotedTotal,
                         boolean pickupOnly, String status, UUID orderId, OffsetDateTime createdAt, List<Item> items) {}
}
