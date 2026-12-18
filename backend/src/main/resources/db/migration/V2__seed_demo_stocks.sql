-- V2__seed_demo_stocks.sql
-- Clearly labelled demonstration equities for India (NSE/BSE) and USA (NASDAQ/NYSE)

INSERT INTO stocks (symbol, company_name, market, exchange, secondary_exchange, currency, sector, headquarters, market_cap_label, summary, is_demo_only)
VALUES
('RELIANCE', 'Reliance Industries', 'IN', 'NSE', 'BSE', 'INR', 'Energy, Retail & Digital Services', 'Mumbai, Maharashtra, India', 'Large Cap · India Index Constituent', 'Diversified Indian conglomerate operating across refining, petrochemicals, telecom, and retail.', TRUE),
('TCS', 'TCS', 'IN', 'NSE', 'BSE', 'INR', 'Information Technology & Consulting', 'Mumbai, Maharashtra, India', 'Large Cap · India IT Services', 'Enterprise IT consulting, cloud modernization, and managed digital engineering.', TRUE),
('INFY', 'Infosys', 'IN', 'NSE', 'BSE', 'INR', 'Information Technology & Digital Transformation', 'Bengaluru, Karnataka, India', 'Large Cap · Dual-Listed India/ADR', 'Global technology services and digital consulting enterprise.', TRUE),
('HDFCBANK', 'HDFC Bank', 'IN', 'BSE', 'NSE', 'INR', 'Private Sector Banking & Financial Services', 'Mumbai, Maharashtra, India', 'Large Cap · Banking Benchmark', 'Indian private sector bank offering retail, wholesale, and treasury services.', TRUE),
('ICICIBANK', 'ICICI Bank', 'IN', 'BSE', 'NSE', 'INR', 'Banking & Institutional Finance', 'Mumbai, Maharashtra, India', 'Large Cap · Private Banking', 'Multinational banking and financial services group.', TRUE),
('SBIN', 'State Bank of India', 'IN', 'BSE', 'NSE', 'INR', 'Public Sector Banking', 'Mumbai, Maharashtra, India', 'Large Cap · Public Sector Bank', 'India public sector banking and financial services institution.', TRUE),
('AAPL', 'Apple', 'US', 'NASDAQ', NULL, 'USD', 'Consumer Hardware & Ecosystem Services', 'Cupertino, California, USA', 'Mega Cap · S&P 500 Constituent', 'Designs personal computing devices, mobile platforms, custom silicon, and services.', TRUE),
('MSFT', 'Microsoft', 'US', 'NASDAQ', NULL, 'USD', 'Enterprise Cloud & Productivity Software', 'Redmond, Washington, USA', 'Mega Cap · Enterprise Software', 'Cloud infrastructure, enterprise productivity software, and developer tools.', TRUE),
('NVDA', 'NVIDIA', 'US', 'NASDAQ', NULL, 'USD', 'Semiconductors & Accelerated Computing', 'Santa Clara, California, USA', 'Mega Cap · Semiconductors', 'Data-center GPUs, networking interconnects, and accelerated computing software.', TRUE),
('AMZN', 'Amazon', 'US', 'NASDAQ', NULL, 'USD', 'Cloud Infrastructure & E-Commerce', 'Seattle, Washington, USA', 'Mega Cap · Cloud & Commerce', 'Global digital commerce logistics and cloud infrastructure.', TRUE),
('GOOGL', 'Alphabet', 'US', 'NASDAQ', NULL, 'USD', 'Digital Platforms & Cloud Computing', 'Mountain View, California, USA', 'Mega Cap · Class A Shares', 'Parent organization of Google Search, YouTube, Android, and Google Cloud.', TRUE),
('TSLA', 'Tesla', 'US', 'NASDAQ', NULL, 'USD', 'Electric Mobility & Energy Storage', 'Austin, Texas, USA', 'Large Cap · Automotive & Energy', 'Electric vehicles, grid-scale battery storage systems, and solar energy.', TRUE),
('JPM', 'JPMorgan Chase', 'US', 'NYSE', NULL, 'USD', 'Global Banking & Asset Management', 'New York, New York, USA', 'Large Cap · NYSE Financial Benchmark', 'Global institutional banking, treasury services, and asset management.', TRUE),
('V', 'Visa', 'US', 'NYSE', NULL, 'USD', 'Global Payments Network', 'San Francisco, California, USA', 'Large Cap · NYSE Payments Infrastructure', 'Global electronic payment clearing and settlement network.', TRUE);

INSERT INTO stock_quotes (stock_id, price, daily_change_pct, data_source, is_demo, quoted_at)
SELECT id, 2894.5000, 1.1800, 'DEMO', TRUE, TIMESTAMP('2026-12-11 10:00:00') FROM stocks WHERE symbol = 'RELIANCE'
UNION ALL
SELECT id, 4182.2500, 0.6400, 'DEMO', TRUE, TIMESTAMP('2026-12-11 10:00:00') FROM stocks WHERE symbol = 'TCS'
UNION ALL
SELECT id, 1864.8000, -0.4200, 'DEMO', TRUE, TIMESTAMP('2026-12-11 10:00:00') FROM stocks WHERE symbol = 'INFY'
UNION ALL
SELECT id, 1742.6000, 0.9100, 'DEMO', TRUE, TIMESTAMP('2026-12-11 10:00:00') FROM stocks WHERE symbol = 'HDFCBANK'
UNION ALL
SELECT id, 1296.4000, 1.3500, 'DEMO', TRUE, TIMESTAMP('2026-12-11 10:00:00') FROM stocks WHERE symbol = 'ICICIBANK'
UNION ALL
SELECT id, 842.1500, -0.2800, 'DEMO', TRUE, TIMESTAMP('2026-12-11 10:00:00') FROM stocks WHERE symbol = 'SBIN'
UNION ALL
SELECT id, 234.8500, 0.7800, 'DEMO', TRUE, TIMESTAMP('2026-12-11 21:00:00') FROM stocks WHERE symbol = 'AAPL'
UNION ALL
SELECT id, 428.4000, 1.0500, 'DEMO', TRUE, TIMESTAMP('2026-12-11 21:00:00') FROM stocks WHERE symbol = 'MSFT'
UNION ALL
SELECT id, 138.6000, 2.1400, 'DEMO', TRUE, TIMESTAMP('2026-12-11 21:00:00') FROM stocks WHERE symbol = 'NVDA'
UNION ALL
SELECT id, 212.3000, -0.5100, 'DEMO', TRUE, TIMESTAMP('2026-12-11 21:00:00') FROM stocks WHERE symbol = 'AMZN'
UNION ALL
SELECT id, 184.9500, 0.4400, 'DEMO', TRUE, TIMESTAMP('2026-12-11 21:00:00') FROM stocks WHERE symbol = 'GOOGL'
UNION ALL
SELECT id, 346.2000, -1.2600, 'DEMO', TRUE, TIMESTAMP('2026-12-11 21:00:00') FROM stocks WHERE symbol = 'TSLA'
UNION ALL
SELECT id, 241.7500, 0.5600, 'DEMO', TRUE, TIMESTAMP('2026-12-11 21:00:00') FROM stocks WHERE symbol = 'JPM'
UNION ALL
SELECT id, 312.4000, 0.3900, 'DEMO', TRUE, TIMESTAMP('2026-12-11 21:00:00') FROM stocks WHERE symbol = 'V';
