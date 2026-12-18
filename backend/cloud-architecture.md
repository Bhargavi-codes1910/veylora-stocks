# Veylora by APPLETTEK — Google Cloud Reference Architecture (`backend/`)

> **Environment Status Notice:** No paid Google Cloud resources, Cloud Run services, Cloud SQL instances, or live payment gateways have been provisioned or activated by this repository. Live market data (`MARKET_DATA_LIVE_ENABLED=false`) and live payments (`veylora.billing.live-payments-enabled=false`) remain disabled by default.

---

## 1. Target Topology

```text
Browser (Veylora React + Firebase Auth Client)
  │  Firebase ID Token (Authorization: Bearer <jwt>)
  ▼
Google Cloud External HTTPS Load Balancer + Cloud Armor (WAF / Edge Rate Limiting)
  │
  ▼
Google Cloud Run (veylora-backend — Java 21 / Spring Boot 3.3, port 8080)
  ├── Firebase Admin SDK (JWT signature, issuer, audience & expiry verification)
  ├── Spring Security Stateless Filter Chain + RBAC (USER / SUPPORT / ADMIN)
  ├── Secret Manager Env Injection (DB_PASSWORD, MARKET_DATA_API_KEY)
  ├── Cloud SQL MySQL 8 Connector (Unix Socket / Private IP + Flyway V1..Vn)
  └── Authorized Market Data Adapter (DemoMarketDataProvider by default)
```

---

## 2. Core GCP Services & Configuration

### A. Compute — Google Cloud Run
- **Container image:** Built from `backend/Dockerfile` (`eclipse-temurin:21-jre-alpine`, non-root `veylora` user).
- **Ingress & Transport:** TLS 1.3 terminated at the HTTPS Load Balancer / Cloud Run ingress; HSTS (`max-age=31536000; includeSubDomains`) enforced by `SecurityConfig`.
- **Scaling & Concurrency:** Stateless REST API (`SessionCreationPolicy.STATELESS`) so horizontal autoscaling works without sticky sessions.
- **Health Checks:** Startup and liveness probes target `GET /actuator/health` (`management.endpoint.health.show-details: never`).

### B. Database — Cloud SQL for MySQL 8.0
- **Connection:** `application-prod.yml` connects via `com.google.cloud.sql.mysql.SocketFactory` (`CLOUD_SQL_CONNECTION_NAME=project:region:instance`) over private IAM-authenticated Cloud SQL proxy socket (or Private Service Connect / VPC private IP).
- **Schema Governance:** Flyway (`V1__init_schema.sql`, `V2__seed_demo_stocks.sql`) owns schema creation and seed integrity; Hibernate uses `spring.jpa.hibernate.ddl-auto=validate` in production.
- **Backups & High Availability:** Enable automated daily backups + point-in-time recovery (binary logging) and regional HA before production launch.
- **Query Safety:** All persistence uses Spring Data JPA / parameterized JPQL queries (`?1` / named parameters) to prevent SQL injection.

### C. Secrets & Credentials — Google Secret Manager
Never bake credentials into `Dockerfile`, `application*.yml`, `.env`, or frontend source. Inject secrets at Cloud Run deployment time via Secret Manager references:
- `DB_PASSWORD` → `projects/<PROJECT_ID>/secrets/veylora-mysql-password/versions/latest`
- `MARKET_DATA_API_KEY` → `projects/<PROJECT_ID>/secrets/veylora-market-data-key/versions/latest` (only when licensed provider integration is activated)
- **Firebase Service Account:** Prefer keyless workload identity using the dedicated Cloud Run runtime service account instead of exporting JSON key files.

### D. IAM Least Privilege
Create a dedicated runtime service account (e.g., `veylora-api-sa@<PROJECT_ID>.iam.gserviceaccount.com`) with only the required roles:
- `roles/cloudsql.client` — Connect to the Cloud SQL MySQL instance
- `roles/secretmanager.secretAccessor` — Read strictly scoped runtime secrets (`DB_PASSWORD`, `MARKET_DATA_API_KEY`)
- `roles/logging.logWriter` — Emit structured application and audit logs
- `roles/monitoring.metricWriter` — Publish JVM, HTTP, and HikariCP metrics

Do **not** grant `roles/editor`, `roles/owner`, or broad project-wide admin roles to the runtime service account.

---

## 3. Security & Rate-Limiting Evolution

### Current MVP Rate Limiter (`RateLimitFilter`)
- **Current implementation:** Bounded in-memory `ConcurrentHashMap` sliding-window counters per instance (`90 req/min` general APIs, `20 req/min` on `/api/v1/admin/**` and `/api/v1/billing/**`, returning `429 RATE_LIMITED` + `Retry-After` + `X-RateLimit-*` headers).
- **Production upgrade path for multi-instance Cloud Run:**
  1. Attach **Google Cloud Armor** edge rate-limiting and OWASP Top-10 WAF rules (SQLi/XSS/scanner mitigation) on the HTTPS Load Balancer.
  2. Replace or back `RateLimitFilter`'s local `ConcurrentHashMap` with **Cloud Memorystore for Redis** atomic token-bucket / sliding-window counters shared across all Cloud Run containers.

### Authentication & Authorization Defense-in-Depth
1. **Firebase ID Token Verification (`FirebaseTokenFilter`):** Validates JWT signature, expiration, and `email_verified == true` before admitting protected API calls (`403 EMAIL_NOT_VERIFIED` if unverified).
2. **RBAC:** `USER`, `SUPPORT`, and `ADMIN` roles stored in MySQL `users.role` and enforced at both URL matcher (`SecurityConfig`) and method level (`@PreAuthorize`). Bootstrap admin elevation is gated strictly on exact email match plus verified Firebase email (`BOOTSTRAP_ADMIN_EMAIL`).
3. **Ownership Validation:** `WatchlistService`, `PriceAlertService`, and `AdminBillingService` scope reads, updates, and deletes strictly by authenticated `principal.userId()`.
4. **Security Audit Trail:** `security_audit_logs` records user provisioning, profile changes, watchlist/alert mutations, manual billing verification, and RBAC changes.

---

## 4. Market Data & Billing Compliance

### Authorized Market Data (`India NSE/BSE` & `USA NASDAQ/NYSE`)
- **No Exchange Scraping:** Scraping NSE, BSE, NASDAQ, or NYSE websites is strictly prohibited.
- **Explicit Demo Separation:** Seeded quotes carry `data_source = DEMO` and `is_demo = true` (`DemoMarketDataProvider`).
- **Authorized Live Activation:** Enabling `MARKET_DATA_LIVE_ENABLED=true` routes to `AuthorizedMarketDataProvider`, which requires a licensed vendor contract (e.g., licensed NSE/BSE data distributor and Polygon.io / Alpaca / Nasdaq Data Link / Alpha Vantage commercial plan) before returning live prices.

### US Manual Zelle & Live Payment Gateways
- Automated card/Stripe processing (`veylora.billing.live-payments-enabled`) is hardcoded `false`.
- No payment card numbers, CVVs, or PAN data are accepted or stored.
- US manual Zelle verification requires an administrator to configure `zelle_config` and manually reconcile submitted `transfer_reference` codes.

---

## 5. Observability — Cloud Logging & Monitoring

- **Cloud Logging:** Standard output logs from Spring Boot are ingested automatically by Cloud Run into Cloud Logging; stack traces are suppressed from HTTP responses via `server.error.*` and `GlobalExceptionHandler`.
- **Recommended Cloud Monitoring Alerts:**
  - HTTP `5xx` error rate > `1%` over 5 minutes
  - Cloud Run request latency `p95 > 1200ms`
  - Cloud SQL CPU > `80%` or active connections > `80%` of `max_connections`
  - Spike in `401` / `403` / `429` responses indicating credential stuffing or abuse
