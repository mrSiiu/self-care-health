package com.team.health.order.adapter.web;

import com.team.health.identity.application.Identity;
import com.team.health.order.application.OrderService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/me/orders")
class OrderController {
  private static final String AUTHORIZATION = "Authorization";
  private final OrderService orders;
  private final Identity identity;

  OrderController(OrderService orders, Identity identity) {
    this.orders = orders;
    this.identity = identity;
  }

  @PostMapping
  OrderService.OrderView create(@RequestHeader(value = AUTHORIZATION, required = false) String auth,
                                @RequestHeader("Idempotency-Key") UUID key,
                                @RequestBody @Valid OrderService.Request request) {
    return orders.create(user(auth), key, request);
  }

  @PostMapping("/quote")
  OrderService.Quote quote(@RequestHeader(value = AUTHORIZATION, required = false) String auth,
                           @RequestBody @Valid OrderService.QuoteRequest request) {
    return orders.quoteCheckout(user(auth), request);
  }

  @GetMapping
  List<OrderService.Header> list(@RequestHeader(value = AUTHORIZATION, required = false) String auth,
                                 @RequestParam(defaultValue = "0") int page) {
    return orders.list(user(auth), page);
  }

  @GetMapping("/{id}")
  OrderService.OrderView detail(@RequestHeader(value = AUTHORIZATION, required = false) String auth,
                                @PathVariable UUID id) {
    return orders.detail(user(auth), id);
  }

  @PostMapping("/{id}/cancel")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void cancel(@RequestHeader(value = AUTHORIZATION, required = false) String auth, @PathVariable UUID id) {
    orders.cancel(user(auth), id);
  }

  private UUID user(String auth) {
    return identity.require(auth, "NGUOI_DUNG").id();
  }
}
