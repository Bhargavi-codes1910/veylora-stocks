package com.applettek.veylora.billing;

import com.applettek.veylora.billing.BillingDtos.*;
import com.applettek.veylora.security.VeyloraPrincipal;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/subscriptions")
@Tag(name = "Subscriptions")
public class SubscriptionController {
    private final BillingService billing;

    public SubscriptionController(BillingService billing) {
        this.billing = billing;
    }

    @GetMapping("/plans")
    public PlansResponse plans() {
        return billing.listPlans();
    }

    @GetMapping("/me")
    public SubscriptionDto me(@AuthenticationPrincipal VeyloraPrincipal principal) {
        return billing.getMySubscription(principal);
    }

    @PostMapping("/cancel")
    public SubscriptionDto cancel(@AuthenticationPrincipal VeyloraPrincipal principal) {
        return billing.cancel(principal);
    }

    @PostMapping("/upgrade")
    public CheckoutResult upgrade(@AuthenticationPrincipal VeyloraPrincipal principal,
                                  @Valid @RequestBody CheckoutRequest req) {
        return billing.upgrade(principal, req.planCode(), req.country());
    }

    @PostMapping("/downgrade")
    public SubscriptionDto downgrade(@AuthenticationPrincipal VeyloraPrincipal principal,
                                     @Valid @RequestBody PlanChangeRequest req) {
        return billing.downgrade(principal, req.planCode());
    }
}
