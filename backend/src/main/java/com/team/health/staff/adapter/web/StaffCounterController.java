package com.team.health.staff.adapter.web;

import com.team.health.identity.application.Identity;
import com.team.health.order.application.OrderService.OrderView;
import com.team.health.staff.application.AssistedOrderService;
import com.team.health.staff.application.CounterService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
class StaffCounterController {
  private static final String AUTH = "Authorization";
  private static final String BRANCHES = "/pharmacist/branches/{branch}";
  private final Identity identity;
  private final CounterService counter;
  private final AssistedOrderService assisted;

  StaffCounterController(Identity identity, CounterService counter, AssistedOrderService assisted) {
    this.identity = identity;
    this.counter = counter;
    this.assisted = assisted;
  }

  @PostMapping(BRANCHES + "/customers/lookup")
  CounterService.CustomerOrders lookup(@RequestHeader(value = AUTH, required = false) String auth,
                                       @PathVariable UUID branch, @Valid @RequestBody Lookup input) {
    return counter.lookup(staff(auth), branch, input.phone());
  }

  @PutMapping(BRANCHES + "/orders/{order}/receipt")
  CounterService.Receipt receipt(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID branch,
                                  @PathVariable UUID order, @Valid @RequestBody CounterService.Payment input) {
    return counter.record(staff(auth), branch, order, input);
  }

  @GetMapping(BRANCHES + "/shift-summary")
  CounterService.Shift shift(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID branch,
                             @RequestParam OffsetDateTime from, @RequestParam OffsetDateTime to,
                             @RequestParam(defaultValue = "0") int page) {
    return counter.shift(staff(auth), branch, from, to, page);
  }

  @PostMapping(BRANCHES + "/assisted-orders")
  AssistedOrderService.Proposal propose(@RequestHeader(value = AUTH, required = false) String auth,
                                         @PathVariable UUID branch, @RequestHeader("Idempotency-Key") UUID key,
                                         @Valid @RequestBody AssistedOrderService.Draft input) {
    return assisted.propose(staff(auth), branch, key, input);
  }

  @GetMapping("/me/assisted-orders")
  List<AssistedOrderService.Proposal> proposals(@RequestHeader(value = AUTH, required = false) String auth,
                                                @RequestParam(defaultValue = "0") int page) {
    return assisted.list(identity.require(auth, "NGUOI_DUNG").id(), page);
  }

  @PostMapping("/me/assisted-orders/{proposal}/accept")
  OrderView accept(@RequestHeader(value = AUTH, required = false) String auth, @PathVariable UUID proposal,
                   @Valid @RequestBody AssistedOrderService.Accept input) {
    return assisted.accept(identity.require(auth, "NGUOI_DUNG").id(), proposal, input);
  }

  private UUID staff(String auth) {
    return identity.require(auth, "DUOC_SI").id();
  }

  record Lookup(@NotBlank @Pattern(regexp = "[+][1-9][0-9]{7,14}") String phone) {}
}
