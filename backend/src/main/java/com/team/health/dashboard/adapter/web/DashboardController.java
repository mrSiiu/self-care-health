package com.team.health.dashboard.adapter.web;

import com.team.health.dashboard.application.DashboardQuery;
import com.team.health.identity.application.Identity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/me/dashboard")
class DashboardController {
  private final DashboardQuery dashboard;
  private final Identity identity;

  DashboardController(DashboardQuery dashboard, Identity identity) {
    this.dashboard = dashboard;
    this.identity = identity;
  }

  @GetMapping
  DashboardQuery.Dashboard get(@RequestHeader(value = "Authorization", required = false) String auth) {
    return dashboard.load(identity.require(auth, "NGUOI_DUNG").id());
  }
}
