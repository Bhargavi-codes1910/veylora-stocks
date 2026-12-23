export type CountryCode = 'IN' | 'US';
export type CurrencyCode = 'INR' | 'USD';
export type ExchangeCode = 'NSE' | 'BSE' | 'NASDAQ' | 'NYSE';
export type UserRole = 'USER' | 'ADMIN' | 'SUPPORT';
export type SubscriptionTier = 'FREE_PREVIEW' | 'PRO' | 'INSTITUTIONAL';
export type SubscriptionStatus = 'ACTIVE_PREVIEW' | 'PENDING_VERIFICATION' | 'ACTIVE' | 'SUSPENDED';
export type MfaStatus = 'RECOMMENDED' | 'TOTP_PLANNED' | 'ENROLLED';

export type AppRoute =
  | '/'
  | '/about'
  | '/pricing'
  | '/security'
  | '/login'
  | '/register'
  | '/forgot-password'
  | '/dashboard'
  | '/stocks'
  | '/stock-dashboard'
  | '/watchlist'
  | '/alerts'
  | `/stocks/${string}`
  | '/subscription'
  | '/payments'
  | '/payment-success'
  | '/payment-failure'
  | '/admin/billing'
  | `/checkout/${string}`
  | '/terms'
  | '/privacy';

export interface StockPricePoint {
  label: string;
  price: number;
}

export interface DemoStock {
  symbol: string;
  companyName: string;
  market: CountryCode;
  exchange: ExchangeCode;
  secondaryExchange?: ExchangeCode;
  currency: CurrencyCode;
  demoPrice: number;
  dailyChangePct: number;
  demoTimestampIso: string;
  sector: string;
  headquarters: string;
  marketCapLabel: string;
  summary: string;
  series: {
    '1D': StockPricePoint[];
    '1W': StockPricePoint[];
    '1M': StockPricePoint[];
    '3M': StockPricePoint[];
  };
}

export interface WatchlistEntry {
  uid?: string;
  symbol: string;
  market: CountryCode;
  exchange: ExchangeCode;
  addedAt?: unknown;
}

export interface PriceAlertRule {
  id: string;
  uid?: string;
  symbol: string;
  condition: 'ABOVE' | 'BELOW';
  targetPrice: number;
  currency: CurrencyCode;
  active: boolean;
  note: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  country: CountryCode;
  currency: CurrencyCode;
  timezone: string;
  role: UserRole;
  subscriptionTier: SubscriptionTier;
  subscriptionStatus: SubscriptionStatus;
  mfaStatus: MfaStatus;
  acceptedTermsAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  emailVerified: boolean;
  authProvider: 'password' | 'google.com' | 'mixed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ZellePaymentConfig {
  enabled: boolean;
  businessDisplayName: string;
  zelleHandle: string;
  verificationNotice: string;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface ManualPaymentRequest {
  id?: string;
  uid: string;
  country: 'US';
  currency: 'USD';
  planId: 'PRO' | 'INSTITUTIONAL';
  amountUsd: number;
  transferReference: string;
  status: 'PENDING_ADMIN_VERIFICATION' | 'VERIFIED' | 'REJECTED';
  reviewerNotes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SecurityAuditLog {
  id?: string;
  actorUid: string;
  action: string;
  resource: string;
  country: CountryCode;
  outcome: 'SUCCESS' | 'DENIED' | 'PENDING';
  createdAt?: unknown;
}

export interface ServerSessionVerification {
  serverVerified: boolean;
  user: {
    uid: string;
    email: string | null;
    emailVerified: boolean;
    signInProvider: string | null;
    issuedAt: number;
    expiresAt: number;
  };
}
