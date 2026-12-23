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
@RequestMapping("/api/v1/admin/billing")
@Tag(name = "Admin Billing")
public class AdminBillingController {
    private final BillingService billing;

    public AdminBillingController(BillingService billing) {
        this.billing = billing;
    }

    @GetMapping("/transactions")
    public List<AdminTransactionDto> transactions() {
        return billing.adminTransactions();
    }

    @GetMapping("/subscriptions")
    public List<AdminSubscriptionDto> subscriptions() {
        return billing.adminSubscriptions();
    }

    @PostMapping("/transactions/{id}/refund")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Boolean> refund(@AuthenticationPrincipal VeyloraPrincipal principal,
                                       @PathVariable long id, @RequestBody(required = false) RefundRequest req) {
        billing.adminRefund(principal, id, req == null ? null : req.amountMinor());
        return Map.of("refunded", true);
    }

    @PutMapping("/plans/{code}/prices")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Boolean> setPrices(@AuthenticationPrincipal VeyloraPrincipal principal,
                                          @PathVariable String code, @RequestBody PriceUpdateRequest req) {
        billing.adminSetPrices(principal, code, req.inrAmountMinor(), req.usdAmountMinor());
        return Map.of("updated", true);
    }
}
