-- V3__payments_and_subscriptions.sql
-- Additive only: creates new billing tables. Does not modify any existing table or data.
-- Money is stored in minor units (paise / cents). No card data is ever stored.

CREATE TABLE subscription_plans (
    code VARCHAR(24) NOT NULL,
    name VARCHAR(60) NOT NULL,
    description VARCHAR(200) NOT NULL DEFAULT '',
    inr_amount_minor BIGINT NOT NULL DEFAULT 0,
    usd_amount_minor BIGINT NULL,
    max_watchlists INT NOT NULL,
    max_alerts INT NOT NULL,
    max_seats INT NOT NULL DEFAULT 1,
    features TEXT NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO subscription_plans (code, name, description, inr_amount_minor, usd_amount_minor, max_watchlists, max_alerts, max_seats, features, sort_order) VALUES
('FREE', 'Free', 'Get started with stock monitoring', 0, 0, 1, 3, 1,
 'India & US market schedules\nBasic watchlist\n3 price alerts', 0),
('PRO', 'Pro', 'For active individual investors', 24900, NULL, 5, 25, 1,
 'Multiple watchlists\n25 price alerts\nAlert history', 1),
('PREMIUM', 'Premium', 'For serious traders', 59900, NULL, 15, 100, 1,
 'Everything in Pro\n100 price alerts\nPriority support', 2),
('TEAMS', 'Teams', 'For teams and advisory desks', 149900, NULL, 50, 500, 5,
 'Everything in Premium\n500 price alerts\n5 team seats', 3);

CREATE TABLE subscriptions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    plan_code VARCHAR(24) NOT NULL,
    pending_plan_code VARCHAR(24) NULL,
    country VARCHAR(2) NOT NULL,
    currency VARCHAR(3) NOT NULL,
    provider VARCHAR(16) NOT NULL,
    provider_subscription_id VARCHAR(100) NULL,
    status VARCHAR(16) NOT NULL,
    current_period_start TIMESTAMP(6) NULL DEFAULT NULL,
    current_period_end TIMESTAMP(6) NULL DEFAULT NULL,
    cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
    cancelled_at TIMESTAMP(6) NULL DEFAULT NULL,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT uq_subscriptions_user UNIQUE (user_id),
    CONSTRAINT fk_subscriptions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_subscriptions_plan FOREIGN KEY (plan_code) REFERENCES subscription_plans (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_subscriptions_provider_sub ON subscriptions (provider_subscription_id);
CREATE INDEX idx_subscriptions_status_end ON subscriptions (status, current_period_end);

CREATE TABLE payment_transactions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    plan_code VARCHAR(24) NOT NULL,
    kind VARCHAR(16) NOT NULL,
    country VARCHAR(2) NOT NULL,
    currency VARCHAR(3) NOT NULL,
    amount_minor BIGINT NOT NULL,
    refunded_amount_minor BIGINT NOT NULL DEFAULT 0,
    provider VARCHAR(16) NOT NULL,
    provider_order_id VARCHAR(100) NULL,
    provider_payment_id VARCHAR(100) NULL,
    provider_subscription_id VARCHAR(100) NULL,
    status VARCHAR(16) NOT NULL,
    failure_reason VARCHAR(200) NULL,
    idempotency_key VARCHAR(80) NOT NULL,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT uq_ptx_idempotency UNIQUE (idempotency_key),
    CONSTRAINT uq_ptx_provider_order UNIQUE (provider, provider_order_id),
    CONSTRAINT uq_ptx_provider_payment UNIQUE (provider, provider_payment_id),
    CONSTRAINT fk_ptx_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_ptx_plan FOREIGN KEY (plan_code) REFERENCES subscription_plans (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_ptx_user_created ON payment_transactions (user_id, created_at);

CREATE TABLE payment_webhook_events (
    id BIGINT NOT NULL AUTO_INCREMENT,
    provider VARCHAR(16) NOT NULL,
    event_id VARCHAR(100) NOT NULL,
    event_type VARCHAR(80) NOT NULL,
    received_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT uq_webhook_provider_event UNIQUE (provider, event_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE invoices (
    id BIGINT NOT NULL AUTO_INCREMENT,
    transaction_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    invoice_number VARCHAR(40) NOT NULL,
    plan_code VARCHAR(24) NOT NULL,
    amount_minor BIGINT NOT NULL,
    currency VARCHAR(3) NOT NULL,
    country VARCHAR(2) NOT NULL,
    period_start TIMESTAMP(6) NULL DEFAULT NULL,
    period_end TIMESTAMP(6) NULL DEFAULT NULL,
    issued_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT uq_invoice_number UNIQUE (invoice_number),
    CONSTRAINT uq_invoice_tx UNIQUE (transaction_id),
    CONSTRAINT fk_invoice_tx FOREIGN KEY (transaction_id) REFERENCES payment_transactions (id) ON DELETE CASCADE,
    CONSTRAINT fk_invoice_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
