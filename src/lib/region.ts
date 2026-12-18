import type { CountryCode, CurrencyCode } from '../types/veylora';

export interface RegionConfig {
  country: CountryCode;
  countryName: string;
  currency: CurrencyCode;
  locale: string;
  timezone: string;
  timezoneLabel: string;
  primaryExchanges: string;
  marketHoursLabel: string;
  openMinutes: number;
  closeMinutes: number;
  recurringProviderName: string;
}

export const REGION_CONFIGS: Record<CountryCode, RegionConfig> = {
  IN: {
    country: 'IN',
    countryName: 'India',
    currency: 'INR',
    locale: 'en-IN',
    timezone: 'Asia/Kolkata',
    timezoneLabel: 'IST (UTC+05:30)',
    primaryExchanges: 'NSE / BSE',
    marketHoursLabel: '09:15 – 15:30 IST',
    openMinutes: 9 * 60 + 15,
    closeMinutes: 15 * 60 + 30,
    recurringProviderName: 'Razorpay (Evaluated — Disabled Pending Verification)',
  },
  US: {
    country: 'US',
    countryName: 'United States',
    currency: 'USD',
    locale: 'en-US',
    timezone: 'America/New_York',
    timezoneLabel: 'ET (New York)',
    primaryExchanges: 'NYSE / NASDAQ',
    marketHoursLabel: '09:30 – 16:00 ET',
    openMinutes: 9 * 60 + 30,
    closeMinutes: 16 * 60,
    recurringProviderName: 'Stripe (Evaluated — Disabled Pending Verification)',
  },
};

export interface PlanPricing {
  id: 'FREE_PREVIEW' | 'PRO' | 'INSTITUTIONAL';
  name: string;
  audience: string;
  inrMonthly: number;
  usdMonthly: number;
  features: string[];
  limits: string;
}

export const VEYLORA_PLANS: PlanPricing[] = [
  {
    id: 'FREE_PREVIEW',
    name: 'Standard Preview',
    audience: 'For individual investors evaluating Veylora',
    inrMonthly: 0,
    usdMonthly: 0,
    limits: '1 cross-border workspace · Schedule & currency tools',
    features: [
      'India (INR) & US (USD) market timezone monitor',
      'Protected personal account & security posture',
      'Email verification & audit log history',
    ],
  },
  {
    id: 'PRO',
    name: 'Veylora Pro',
    audience: 'For cross-border India & US professionals',
    inrMonthly: 1499,
    usdMonthly: 19,
    limits: 'Up to 10 tracked portfolios · Multi-currency tax lots',
    features: [
      'Unified INR & USD net-worth & allocation views',
      'Automated exchange-hour & FX calendar alerts',
      'Priority support & enhanced session controls',
    ],
  },
  {
    id: 'INSTITUTIONAL',
    name: 'Veylora Desk',
    audience: 'For family offices & advisory teams',
    inrMonthly: 4999,
    usdMonthly: 59,
    limits: 'Role-based team access · Full audit export',
    features: [
      'Multi-role workspace (Admin, Support, Analyst)',
      'Extended security audit retention & review logs',
      'Dedicated compliance & manual billing review',
    ],
  },
];

export function formatCurrency(amount: number, country: CountryCode): string {
  const cfg = REGION_CONFIGS[country];
  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatRegionalDateTime(date: Date, country: CountryCode, timezone?: string): string {
  const cfg = REGION_CONFIGS[country];
  return new Intl.DateTimeFormat(cfg.locale, {
    timeZone: timezone || cfg.timezone,
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: country === 'US',
  }).format(date);
}

export function getExchangeSessionState(date: Date, country: CountryCode): {
  timeString: string;
  dateString: string;
  isRegularSessionOpen: boolean;
  sessionStatusLabel: string;
} {
  const cfg = REGION_CONFIGS[country];
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: cfg.timezone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const weekday = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const totalMinutes = hour * 60 + minute;

  const isWeekday = !['Sat', 'Sun'].includes(weekday);
  const isRegularSessionOpen =
    isWeekday && totalMinutes >= cfg.openMinutes && totalMinutes < cfg.closeMinutes;

  const timeString = new Intl.DateTimeFormat(cfg.locale, {
    timeZone: cfg.timezone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: country === 'US',
  }).format(date);

  const dateString = new Intl.DateTimeFormat(cfg.locale, {
    timeZone: cfg.timezone,
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);

  return {
    timeString,
    dateString,
    isRegularSessionOpen,
    sessionStatusLabel: isRegularSessionOpen ? 'Regular Session Open' : 'Regular Session Closed',
  };
}
