package com.team.health.order.adapter.integration;

import com.team.health.order.application.PrescriptionEvents;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

@Configuration(proxyBeanMethods = false)
@EnableScheduling
@ConditionalOnProperty(name = "orders.prescription-events.enabled", matchIfMissing = true)
class PrescriptionEventScheduler {
  private static final Logger LOG = LoggerFactory.getLogger(PrescriptionEventScheduler.class);
  private final PrescriptionEvents events;
  private final Timer projectionLag;
  private final Counter projectionFailure;

  PrescriptionEventScheduler(PrescriptionEvents events, MeterRegistry registry) {
    this.events = events;
    this.projectionLag = registry.timer("pharmacy.outbox.projection.lag");
    this.projectionFailure = registry.counter("pharmacy.outbox.projection.errors");
  }

  @Scheduled(fixedDelayString = "${orders.prescription-events.delay-ms:2000}")
  void projectOffers() {
    try {
      events.projectBatch().forEach(projectionLag::record);
    } catch (RuntimeException failure) {
      projectionFailure.increment();
      LOG.warn("Prescription event projection failed. The next run will retry pending events.");
    }
  }
}
