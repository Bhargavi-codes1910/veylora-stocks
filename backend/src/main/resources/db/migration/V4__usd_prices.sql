UPDATE subscription_plans SET usd_amount_minor = 400 WHERE code = 'PRO' AND usd_amount_minor IS NULL;
UPDATE subscription_plans SET usd_amount_minor = 900 WHERE code = 'PREMIUM' AND usd_amount_minor IS NULL;
UPDATE subscription_plans SET usd_amount_minor = 2000 WHERE code = 'TEAMS' AND usd_amount_minor IS NULL;
