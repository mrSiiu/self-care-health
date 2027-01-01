package com.team.health.order.application;

import static com.team.health.shared.BusinessException.*;

import com.team.health.order.application.OrderService.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CartService {
  private final CartRepository cart;
  private final OrderRepository orders;
  private final OrderService checkout;

  CartService(CartRepository cart, OrderRepository orders, OrderService checkout) {
    this.cart = cart;
    this.orders = orders;
    this.checkout = checkout;
  }

  @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
  public Snapshot read(UUID owner) {
    Map<GroupKey, List<CartLine>> grouped = new LinkedHashMap<>();
    for (var line : cart.lines(owner)) {
      var key = new GroupKey(line.prescriptionId(), line.approvedVersion(), line.branchId(), line.receipt(), line.payment());
      grouped.computeIfAbsent(key, ignored -> new ArrayList<>()).add(line);
    }
    var groups = grouped.entrySet().stream().map(entry -> {
      var lines = entry.getValue();
      var total = lines.stream().filter(CartLine::eligible)
          .map(line -> line.unitPrice().multiply(BigDecimal.valueOf(line.quantity())))
          .reduce(BigDecimal.ZERO, BigDecimal::add);
      return new CheckoutGroup(entry.getKey(), lines, total);
    }).toList();
    return new Snapshot(groups, cart.pending(owner), cart.offers(owner));
  }

  public List<OfferLine> otcOptions(UUID owner, UUID medicine) {
    return cart.otcOptions(owner, medicine);
  }

  @Transactional
  public void select(UUID owner, UUID line, Selection input) {
    orders.lockBuyer(owner).orElseThrow(() -> missing());
    var item = new Item(line, input.quantity(), input.unitCode());
    var prepared = checkout.prepare(owner, input.prescriptionId(), input.approvedVersion(), input.branchId(),
        input.receipt(), input.payment(), Map.of(line, item)).getFirst();
    if (prepared.line().prescription()) {
      throw conflict("Thuốc kê đơn được xác nhận qua đề xuất giữ thuốc tại quầy.");
    }
    cart.save(owner, line, input);
  }

  @Transactional
  public void remove(UUID owner, UUID line) {
    orders.lockBuyer(owner).orElseThrow(() -> missing());
    cart.remove(owner, line);
  }

  public record Selection(@NotNull UUID prescriptionId, @NotNull @PositiveOrZero Integer approvedVersion,
                          @NotNull UUID branchId, @NotNull Receipt receipt, @NotNull Payment payment,
                          @NotNull @Positive Integer quantity, @Pattern(regexp = "[A-Z][A-Z0-9_]{0,19}") String unitCode) {}
  public record CartLine(UUID prescriptionId, int approvedVersion, UUID branchId, Receipt receipt, Payment payment,
                         UUID lineId, UUID medicineId, String name, int quantity, String unitCode,
                         int unitFactor, BigDecimal unitPrice, boolean eligible) {}
  public record GroupKey(UUID prescriptionId, int approvedVersion, UUID branchId, Receipt receipt, Payment payment) {}
  public record CheckoutGroup(GroupKey key, List<CartLine> lines, BigDecimal total) {}
  public record Pending(UUID prescriptionId, int version, String status) {}
  public record OfferLine(UUID prescriptionId, int approvedVersion, UUID lineId, UUID medicineId, String name,
                          int remainingBaseQuantity) {}
  public record Snapshot(List<CheckoutGroup> checkoutGroups, List<Pending> pendingPrescriptions,
                         List<OfferLine> assistedOffers) {}
}
