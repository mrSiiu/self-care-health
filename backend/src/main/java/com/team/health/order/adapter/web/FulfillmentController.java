package com.team.health.order.adapter.web;

import com.team.health.identity.application.Identity;
import com.team.health.order.application.OrderService;
import com.team.health.order.domain.FulfillmentPolicy;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin/orders")
class FulfillmentController {
  private final Identity identity;
  private final OrderService orders;

  FulfillmentController(Identity identity, OrderService orders) {
    this.identity = identity;
    this.orders = orders;
  }

  @PutMapping("/{id}/status")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void advance(@RequestHeader(value = "Authorization", required = false) String auth,
               @PathVariable UUID id, @Valid @RequestBody Transition input) {
    identity.require(auth, "ADMIN");
    orders.advance(id, input.expected(), input.target());
  }

  record Transition(@NotNull FulfillmentPolicy.Status expected, @NotNull FulfillmentPolicy.Status target) {}
}
