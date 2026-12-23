package com.applettek.veylora.billing;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

/** Hourly job that expires subscriptions whose paid period has ended. */
@Configuration
@EnableScheduling
public class BillingScheduler {

    private static final Logger log = LoggerFactory.getLogger(BillingScheduler.class);
    private final BillingService billing;

    public BillingScheduler(BillingService billing) {
        this.billing = billing;
    }

    @Scheduled(initialDelay = 300_000, fixedDelay = 3_600_000)
    public void expireDue() {
        try {
            int n = billing.expireDueSubscriptions();
            if (n > 0) {
                log.info("Expired {} subscription(s)", n);
            }
        } catch (RuntimeException ex) {
            log.warn("Subscription expiry job failed: {}", ex.getClass().getSimpleName());
        }
    }
}
