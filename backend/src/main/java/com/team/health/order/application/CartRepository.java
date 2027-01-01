package com.team.health.order.application;

import com.team.health.order.application.CartService.*;
import java.util.List;
import java.util.UUID;

public interface CartRepository {
  List<CartLine> lines(UUID owner);
  List<Pending> pending(UUID owner);
  List<OfferLine> offers(UUID owner);
  List<OfferLine> otcOptions(UUID owner, UUID medicine);
  void save(UUID owner, UUID line, Selection selection);
  void remove(UUID owner, UUID line);
  void removeOrdered(UUID owner, UUID order);
}
