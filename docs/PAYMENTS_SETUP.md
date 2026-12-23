# Veylora payments — setup notes

Payments run on the Spring Boot backend (Render). Secrets live only in Render environment variables.

| Variable | Purpose |
|---|---|
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Razorpay API keys (start with `rzp_test_` for test mode) |
| `RAZORPAY_WEBHOOK_SECRET` | Secret you choose when creating the Razorpay webhook |
| `STRIPE_SECRET_KEY` | Stripe secret key (`sk_test_...` for test mode) |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret (`whsec_...`) |
| `LIVE_PAYMENTS_ENABLED` | Leave `false`. Live keys (`rzp_live_`, `sk_live_`) are refused unless this is `true` |
| `FRONTEND_BASE_URL` | Defaults to `https://veylora-stocks.web.app` |

Webhook URLs:
- Razorpay: `https://veylora-stocks.onrender.com/api/v1/payments/razorpay/webhook` — events `payment.captured`, `payment.failed`, `refund.processed`
- Stripe: `https://veylora-stocks.onrender.com/api/v1/payments/stripe/webhook` — events `checkout.session.completed`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.deleted`, `checkout.session.expired`, `charge.refunded`

Behaviour notes:
- Amounts always come from the `subscription_plans` table, never from the browser.
- India: each Razorpay payment covers one month (renew before it ends). Stripe (USA) renews automatically.
- USD prices start empty; an admin sets them in Admin billing. Stripe checkout stays off for a plan until it has a USD price.
- Plan limits (watchlists/alerts/seats) are stored and shown, but are not yet enforced by other features.
