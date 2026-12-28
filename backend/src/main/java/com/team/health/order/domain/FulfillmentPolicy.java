package com.team.health.order.domain;

public final class FulfillmentPolicy {
  private FulfillmentPolicy() {}

  public enum Status { MOI, DANG_CHUAN_BI, SAN_SANG, DANG_GIAO, HOAN_TAT, DA_HUY }

  public static boolean canAdvance(Status current, Status next, boolean pickup) {
    return switch (current) {
      case MOI -> next == Status.DANG_CHUAN_BI;
      case DANG_CHUAN_BI -> next == (pickup ? Status.SAN_SANG : Status.DANG_GIAO);
      case SAN_SANG, DANG_GIAO -> next == Status.HOAN_TAT;
      case HOAN_TAT, DA_HUY -> false;
    };
  }
}
