package com.team.health.staff.application;

import com.team.health.order.application.OrderService.Item;
import com.team.health.staff.application.AssistedOrderService.*;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AssistedOrderRepository {
  Optional<Header> byKey(UUID staff, UUID key);
  Optional<Header> create(UUID staff, UUID branch, UUID key, Draft input, com.team.health.order.application.OrderService.Quote quote);
  List<Item> items(UUID proposal);
  void addItems(UUID proposal, List<Item> items);
  Optional<Header> findOwned(UUID owner, UUID proposal, boolean lock);
  List<Header> listOwned(UUID owner, long offset);
  void linkOrder(UUID id, UUID order);
}
