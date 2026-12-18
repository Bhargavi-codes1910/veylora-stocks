-- V1__init_schema.sql
-- Veylora by APPLETTEK — MySQL 8 Relational Schema (aligned with Hibernate 6.5 ddl-auto=validate)

CREATE TABLE users (
    id BIGINT NOT NULL AUTO_INCREMENT,
    firebase_uid VARCHAR(128) NOT NULL,
    email VARCHAR(254) NOT NULL,
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    display_name VARCHAR(100) NOT NULL,
    country VARCHAR(2) NOT NULL DEFAULT 'US',
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    timezone VARCHAR(64) NOT NULL DEFAULT 'America/New_York',
    role VARCHAR(16) NOT NULL DEFAULT 'USER',
    subscription_tier VARCHAR(24) NOT NULL DEFAULT 'FREE_PREVIEW',
    subscription_status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE_PREVIEW',
    mfa_status VARCHAR(24) NOT NULL DEFAULT 'RECOMMENDED',
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT uq_users_firebase_uid UNIQUE (firebase_uid),
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT chk_users_country CHECK (country IN ('IN', 'US')),
    CONSTRAINT chk_users_currency CHECK (currency IN ('INR', 'USD')),
    CONSTRAINT chk_users_role CHECK (role IN ('USER', 'SUPPORT', 'ADMIN'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_users_role ON users (role);
CREATE INDEX idx_users_country ON users (country);

CREATE TABLE stocks (
    id BIGINT NOT NULL AUTO_INCREMENT,
    symbol VARCHAR(20) NOT NULL,
    company_name VARCHAR(140) NOT NULL,
    market VARCHAR(2) NOT NULL,
    exchange VARCHAR(16) NOT NULL,
    secondary_exchange VARCHAR(16) NULL,
    currency VARCHAR(3) NOT NULL,
    sector VARCHAR(120) NOT NULL,
    headquarters VARCHAR(140) NOT NULL,
    market_cap_label VARCHAR(120) NOT NULL,
    summary TEXT NOT NULL,
    is_demo_only BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT uq_stocks_symbol_exchange UNIQUE (symbol, exchange),
    CONSTRAINT chk_stocks_market CHECK (market IN ('IN', 'US')),
    CONSTRAINT chk_stocks_exchange CHECK (exchange IN ('NSE', 'BSE', 'NASDAQ', 'NYSE')),
    CONSTRAINT chk_stocks_currency CHECK (currency IN ('INR', 'USD'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_stocks_symbol ON stocks (symbol);
CREATE INDEX idx_stocks_market_exchange ON stocks (market, exchange);

CREATE TABLE stock_quotes (
    id BIGINT NOT NULL AUTO_INCREMENT,
    stock_id BIGINT NOT NULL,
    price DECIMAL(14, 4) NOT NULL,
    daily_change_pct DECIMAL(7, 4) NOT NULL,
    data_source VARCHAR(32) NOT NULL DEFAULT 'DEMO',
    is_demo BOOLEAN NOT NULL DEFAULT TRUE,
    quoted_at TIMESTAMP(6) NOT NULL,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_stock_quotes_stock FOREIGN KEY (stock_id) REFERENCES stocks (id) ON DELETE CASCADE,
    CONSTRAINT chk_stock_quotes_price CHECK (price > 0),
    CONSTRAINT chk_stock_quotes_source CHECK (data_source IN ('DEMO', 'AUTHORIZED_PROVIDER'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_stock_quotes_stock_quoted_at ON stock_quotes (stock_id, quoted_at DESC);

CREATE TABLE watchlists (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    stock_id BIGINT NOT NULL,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT uq_watchlists_user_stock UNIQUE (user_id, stock_id),
    CONSTRAINT fk_watchlists_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_watchlists_stock FOREIGN KEY (stock_id) REFERENCES stocks (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_watchlists_user_id ON watchlists (user_id);

CREATE TABLE price_alerts (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    stock_id BIGINT NOT NULL,
    condition_type VARCHAR(12) NOT NULL,
    target_price DECIMAL(14, 4) NOT NULL,
    currency VARCHAR(3) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    note VARCHAR(160) NOT NULL DEFAULT '',
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_price_alerts_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_price_alerts_stock FOREIGN KEY (stock_id) REFERENCES stocks (id) ON DELETE CASCADE,
    CONSTRAINT chk_price_alerts_cond CHECK (condition_type IN ('ABOVE', 'BELOW')),
    CONSTRAINT chk_price_alerts_target CHECK (target_price > 0),
    CONSTRAINT chk_price_alerts_currency CHECK (currency IN ('INR', 'USD'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_price_alerts_user_active ON price_alerts (user_id, active);

CREATE TABLE zelle_config (
    id SMALLINT NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT FALSE,
    business_display_name VARCHAR(120) NOT NULL,
    zelle_handle VARCHAR(120) NOT NULL DEFAULT '',
    verification_notice VARCHAR(500) NOT NULL,
    updated_by_uid VARCHAR(128) NOT NULL,
    updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE manual_payment_requests (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    country VARCHAR(2) NOT NULL DEFAULT 'US',
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    plan_id VARCHAR(24) NOT NULL,
    amount_usd DECIMAL(10, 2) NOT NULL,
    transfer_reference VARCHAR(64) NOT NULL,
    status VARCHAR(36) NOT NULL DEFAULT 'PENDING_ADMIN_VERIFICATION',
    reviewer_notes VARCHAR(300) NOT NULL DEFAULT '',
    reviewed_by_uid VARCHAR(128) NULL,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT fk_mpr_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_mpr_status CHECK (status IN ('PENDING_ADMIN_VERIFICATION', 'VERIFIED', 'REJECTED')),
    CONSTRAINT chk_mpr_plan CHECK (plan_id IN ('PRO', 'INSTITUTIONAL')),
    CONSTRAINT chk_mpr_amount CHECK (amount_usd > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_mpr_user_status ON manual_payment_requests (user_id, status);

CREATE TABLE security_audit_logs (
    id BIGINT NOT NULL AUTO_INCREMENT,
    actor_uid VARCHAR(128) NOT NULL,
    action VARCHAR(64) NOT NULL,
    resource VARCHAR(128) NOT NULL,
    country VARCHAR(2) NOT NULL DEFAULT 'US',
    outcome VARCHAR(16) NOT NULL,
    client_ip_hash VARCHAR(64) NULL,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT chk_audit_outcome CHECK (outcome IN ('SUCCESS', 'DENIED', 'PENDING'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_audit_actor_created ON security_audit_logs (actor_uid, created_at DESC);
CREATE INDEX idx_audit_created ON security_audit_logs (created_at DESC);
