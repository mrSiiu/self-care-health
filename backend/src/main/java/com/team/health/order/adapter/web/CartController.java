package com.team.health.order.adapter.web;

import com.team.health.identity.application.Identity;
import com.team.health.order.application.CartService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/me/cart")
class CartController {
  private static final String AUTH = "Authorization";
  private final Identity identity;
  private final CartService cart;

  CartController(Identity identity, CartService cart) {
    this.identity = identity;
    this.cart = cart;
  }

  @GetMapping
  CartService.Snapshot read(@RequestHeader(value = AUTH, required = false) String auth) {
    return cart.read(customer(auth));
  }

  @GetMapping("/options/{medicine}")
  List<CartService.OfferLine> otcOptions(@RequestHeader(value = AUTH, required = false) String auth,
                                                    @PathVariable UUID medicine) {
    return cart.otcOptions(customer(auth), medicine);
  }

  @PutMapping("/items/{line}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void select(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID line,
              @RequestBody @Valid CartService.Selection input) {
    cart.select(customer(auth), line, input);
  }

  @DeleteMapping("/items/{line}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void remove(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID line) {
    cart.remove(customer(auth), line);
  }

  private UUID customer(String auth) {
    return identity.require(auth, "NGUOI_DUNG").id();
  }
}
