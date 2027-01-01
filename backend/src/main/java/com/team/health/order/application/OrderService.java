package com.team.health.order.application;

import static com.team.health.shared.BusinessException.*;

import com.team.health.inventory.application.InventoryService;
import com.team.health.order.domain.CheckoutPolicy;
import com.team.health.order.domain.FulfillmentPolicy;
import com.team.health.shared.BusinessException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {
  private static final ZoneId BUSINESS_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
  private final OrderRepository repository;

  private final CartRepository cart;

  private final InventoryService inventory;

  OrderService(OrderRepository repository, CartRepository cart, InventoryService inventory) {
    this.repository = repository;
    this.cart = cart;
    this.inventory = inventory;
  }

  @Transactional
  public OrderView create(UUID user, UUID key, Request request) {
    if (request.receipt() == Receipt.GIAO_HANG && (request.address() == null || request.address().isBlank())) {
      throw badRequest("Cần địa chỉ giao hàng.");
    }
    String address = request.receipt() == Receipt.GIAO_HANG ? request.address().strip() : null;
    var quantities = indexItems(request.items());

    // Serialize retries for the same buyer before reserving approved quantities or lots.
    repository.lockBuyer(user).orElseThrow(BusinessException::missing);
    var existing = repository.findByKey(user, key);
    if (existing.isPresent()) {
      var order = view(existing.get());
      var original = new HashMap<UUID, Item>();
      order.items().forEach(line -> original.put(line.lineId(), new Item(line.lineId(), line.quantity(), line.unitCode())));
      if (!order.prescriptionId().equals(request.prescriptionId()) || !order.branchId().equals(request.branchId())
          || order.receipt() != request.receipt() || order.payment() != request.payment()
          || !Objects.equals(existing.get().requestedVersion(), request.approvedVersion())
          || !sameQuotedTotal(existing.get().expectedTotal(), request.expectedTotal())
          || !Objects.equals(order.address(), address) || !original.equals(quantities)) {
        throw conflict("Mã chống đặt trùng đã được dùng cho yêu cầu khác.");
      }
      return order;
    }

    var lines = prepare(user, request.prescriptionId(), request.approvedVersion(),
        request.branchId(), request.receipt(), request.payment(), quantities);
    BigDecimal total = lines.stream().map(PreparedLine::total).reduce(BigDecimal.ZERO, BigDecimal::add);
    CheckoutPolicy.requireTotalWithinLimit(total);
    if (request.expectedTotal() != null && request.expectedTotal().compareTo(total) != 0) {
      throw conflict("Tổng tiền đã thay đổi. Vui lòng xem lại giá trước khi xác nhận.");
    }

    UUID orderId = repository.create(user, key, request, address, total);
    for (var prepared : lines) {
      var line = prepared.line();
      repository.insertLine(orderId, line, prepared.item().quantity(), prepared.unit(), prepared.baseQuantity());
      inventory.reserve(orderId, request.branchId(), line.id(), line.medicineId(), prepared.baseQuantity());
    }
    cart.removeOrdered(user, orderId);
    return detail(user, orderId);
  }

  @Transactional
  public Quote quote(UUID owner, UUID prescription, int version, UUID branch, List<Item> items) {
    var lines = prepare(owner, prescription, version, branch, Receipt.TAI_QUAY, Payment.TAI_QUAY, indexItems(items));
    BigDecimal total = lines.stream().map(PreparedLine::total).reduce(BigDecimal.ZERO, BigDecimal::add);
    CheckoutPolicy.requireTotalWithinLimit(total);
    return new Quote(total, lines.stream().anyMatch(line -> line.line().prescription()));
  }

  @Transactional
  public Quote quoteCheckout(UUID owner, QuoteRequest request) {
    var lines = prepare(owner, request.prescriptionId(), request.approvedVersion(), request.branchId(),
        request.receipt(), request.payment(), indexItems(request.items()));
    requireStock(request.branchId(), lines);
    BigDecimal total = lines.stream().map(PreparedLine::total).reduce(BigDecimal.ZERO, BigDecimal::add);
    CheckoutPolicy.requireTotalWithinLimit(total);
    return new Quote(total, lines.stream().anyMatch(line -> line.line().prescription()));
  }

  void requireStock(UUID branch, List<PreparedLine> lines) {
    Map<UUID, Long> quantities = new HashMap<>();
    for (var line : lines) {
      quantities.merge(line.line().medicineId(), (long) line.baseQuantity(), Long::sum);
    }
    for (var quantity : quantities.entrySet()) {
      if (inventory.available(branch, quantity.getKey()) < quantity.getValue()) {
        throw conflict("Nhà thuốc đã hết số lượng có thể đặt cho mặt hàng này.");
      }
    }
  }

  private Map<UUID, Item> indexItems(List<Item> items) {
    var indexed = new HashMap<UUID, Item>();
    for (var item : items) {
      if (indexed.putIfAbsent(item.lineId(), item) != null) {
        throw badRequest("Không gửi trùng dòng đơn thuốc.");
      }
    }
    return indexed;
  }

  private boolean sameQuotedTotal(BigDecimal saved, BigDecimal requested) {
    return saved == null || requested == null ? saved == requested : saved.compareTo(requested) == 0;
  }

  List<PreparedLine> prepare(UUID user, UUID prescriptionId, Integer version, UUID branch,
                             Receipt receipt, Payment payment, Map<UUID, Item> items) {
    var prescription = lockPrescription(prescriptionId, user);
    CheckoutPolicy.requireApproved(prescription.status());
    if (version != null && version != prescription.version()) {
      throw conflict("Phiên bản đơn được duyệt đã thay đổi.");
    }
    repository.findBranch(branch).orElseThrow(BusinessException::missing);
    var lines = repository.lockApprovedLines(prescriptionId, items.keySet());
    if (lines.size() != items.size()) {
      throw conflict("Có dòng thuốc không thuộc đơn hoặc chưa xác định được thuốc.");
    }

    var prepared = new ArrayList<PreparedLine>();
    for (var line : lines) {
      var item = items.get(line.id());
      var unit = item.unitCode() == null ? new SaleUnit(null, 1, line.price())
          : repository.lockSaleUnit(line.medicineId(), item.unitCode())
              .orElseThrow(() -> conflict("Quy cách này không có trong danh mục."));
      int base = CheckoutPolicy.baseQuantity(item.quantity(), unit.factor());
      CheckoutPolicy.requireOrderable(unit.price(), line.approved(), repository.quantityAlreadyOrdered(line.id()), base);
      if (line.prescription()) {
        CheckoutPolicy.requireValidPrescription(prescription.type(), prescription.prescribedDate(),
            LocalDate.now(BUSINESS_ZONE), receipt == Receipt.TAI_QUAY && payment == Payment.TAI_QUAY);
      }
      prepared.add(new PreparedLine(line, item, unit, base));
    }
    return prepared;
  }

  record PreparedLine(ApprovedLine line, Item item, SaleUnit unit, int baseQuantity) {
    BigDecimal total() {
      return unit.price().multiply(BigDecimal.valueOf(item.quantity()));
    }
  }

  public List<Header> list(UUID user, int page) {
    if (page < 0) {
      throw badRequest("Số trang không hợp lệ.");
    }
    return repository.list(user, page);
  }

  public OrderView detail(UUID user, UUID id) {
    return view(owned(user, id));
  }

  @Transactional
  public void cancel(UUID user, UUID id) {
    var order = owned(user, id);
    lockPrescription(order.prescriptionId(), user);
    var current = owned(user, id);
    if ("DA_HUY".equals(current.status())) {
      return;
    }
    int changed = repository.markCancelled(user, id);
    if (changed != 1) {
      throw conflict("Đơn không còn ở trạng thái cho phép hủy.");
    }
    inventory.release(id);
  }

  @Transactional
  public void advance(UUID id, FulfillmentPolicy.Status expected, FulfillmentPolicy.Status target) {
    var order = repository.lockOrder(id).orElseThrow(() -> missing());
    var current = FulfillmentPolicy.Status.valueOf(order.status());
    if (current == target && FulfillmentPolicy.canAdvance(expected, target, "TAI_QUAY".equals(order.receipt()))) {
      return;
    }
    if (current != expected || !FulfillmentPolicy.canAdvance(current, target, "TAI_QUAY".equals(order.receipt()))) {
      throw conflict("Đơn đặt không ở trạng thái cho phép thực hiện bước này.");
    }
    repository.updateStatus(id, target);
  }

  private Prescription lockPrescription(UUID id, UUID user) {
    return repository.lockOwnedPrescription(id, user).orElseThrow(() -> missing());
  }

  private Header owned(UUID user, UUID id) {
    return repository.findOwned(user, id).orElseThrow(() -> missing());
  }

  private OrderView view(Header header) {
    var items = repository.listLines(header.id());
    return new OrderView(header.id(), header.prescriptionId(), header.branchId(), Receipt.valueOf(header.receipt()),
        Payment.valueOf(header.payment()), header.address(), header.status(), header.total(), header.createdAt(), items);
  }

  public enum Receipt { TAI_QUAY, GIAO_HANG }
  public enum Payment { TAI_QUAY, ONLINE }

  public record Request(@NotNull UUID prescriptionId, @NotNull UUID branchId, @NotNull Receipt receipt,
                 @NotNull Payment payment, @Size(max = 255) String address,
                 @NotEmpty @Size(max = 50) List<@NotNull @Valid Item> items, @PositiveOrZero Integer approvedVersion,
                 @PositiveOrZero @Digits(integer = 12, fraction = 0) BigDecimal expectedTotal) {}
  public record Item(@NotNull UUID lineId, @NotNull @Positive Integer quantity,
                     @Pattern(regexp = "[A-Z][A-Z0-9_]{0,19}") String unitCode) {}
  public record Prescription(String type, String status, LocalDate prescribedDate, int version) {}
  public record ApprovedLine(UUID id, UUID medicineId, int approved, BigDecimal price, boolean prescription) {}
  public record Header(UUID id, UUID prescriptionId, UUID branchId, String receipt, String payment, String address,
                String status, BigDecimal total, OffsetDateTime createdAt, Integer requestedVersion, BigDecimal expectedTotal) {}
  public record OrderView(UUID id, UUID prescriptionId, UUID branchId, Receipt receipt, Payment payment, String address,
                   String status, BigDecimal total, OffsetDateTime createdAt, List<Line> items) {}
  public record Line(UUID lineId, int quantity, BigDecimal unitPrice, String unitCode, int unitFactor, int baseQuantity) {}
  public record QuoteRequest(@NotNull UUID prescriptionId, @NotNull @PositiveOrZero Integer approvedVersion,
                             @NotNull UUID branchId, @NotNull Receipt receipt, @NotNull Payment payment,
                             @NotEmpty @Size(max = 50) List<@NotNull @Valid Item> items) {}
  public record Quote(BigDecimal total, boolean pickupOnly) {}
  public record SaleUnit(String code, int factor, BigDecimal price) {}
}
