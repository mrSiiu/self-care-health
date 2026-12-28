package com.team.health.dashboard.application;

import java.time.OffsetDateTime;
import java.util.UUID;

public interface DashboardQuery {
  Dashboard load(UUID owner);

  record Dashboard(NextDose nextDose, long pendingPrescriptions, long activeOrders, long cabinetItems) {}
  record NextDose(UUID id, String medicine, OffsetDateTime dueAt) {}
}
