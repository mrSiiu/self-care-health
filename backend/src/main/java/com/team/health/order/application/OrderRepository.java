package com.team.health.order.application;

import com.team.health.order.application.OrderService.*;
import com.team.health.order.domain.FulfillmentPolicy;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

public interface OrderRepository {
  Optional<UUID> lockBuyer(UUID user);

  Optional<Header> findByKey(UUID user, UUID key);

  Optional<UUID> findBranch(UUID branch);

  List<ApprovedLine> lockApprovedLines(UUID prescription, Set<UUID> lines);

  UUID create(UUID user, UUID key, Request request, String address, BigDecimal total);

  void insertLine(UUID orderId, ApprovedLine line, int sold, SaleUnit unit, int baseQuantity);

  Optional<SaleUnit> lockSaleUnit(UUID medicine, String code);
  long quantityAlreadyOrdered(UUID line);




  List<Header> list(UUID user, int page);

  int markCancelled(UUID user, UUID id);



  Optional<Prescription> lockOwnedPrescription(UUID id, UUID user);

  Optional<Header> findOwned(UUID user, UUID id);

  List<Line> listLines(UUID order);

  Optional<Header> lockOrder(UUID id);

  void updateStatus(UUID id, FulfillmentPolicy.Status status);
}
