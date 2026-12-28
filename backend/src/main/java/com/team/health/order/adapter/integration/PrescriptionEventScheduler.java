package com.team.health.order.adapter.integration;

import com.team.health.order.application.PrescriptionEvents;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

@Configuration(proxyBeanMethods = false)
@EnableScheduling
@ConditionalOnProperty(name = "orders.prescription-events.enabled", matchIfMissing = true)
class PrescriptionEventScheduler {
  private final PrescriptionEvents events;

  PrescriptionEventScheduler(PrescriptionEvents events) {
    this.events = events;
  }

  @Scheduled(fixedDelayString = "${orders.prescription-events.delay-ms:2000}")
  void projectOffers() {
    events.projectBatch();
  }
}
