import { apiFetch } from './api';
import type { CountryCode } from '../types/veylora';

export interface BillingPlan {
  code: string;
  name: string;
  description: string;
  features: string[];
  maxWatchlists: number;
  maxAlerts: number;
  maxSeats: number;
  inrAmountMinor: number;
  usdAmountMinor: number | null;
  active: boolean;
}

export interface PlansResponse {
  plans: BillingPlan[];
  razorpayAvailable: boolean;
  stripeAvailable: boolean;
  razorpayUsdAvailable: boolean;
  livePaymentsEnabled: boolean;
}

export type SubscriptionStatus = 'ACTIVE' | 'PENDING' | 'CANCELLED' | 'PAST_DUE' | 'EXPIRED';

export interface MySubscription {
  planCode: string;
  planName: string;
  status: SubscriptionStatus;
  entitled: boolean;
  provider: 'RAZORPAY' | 'STRIPE' | null;
  country: string | null;
  currency: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  pendingPlanCode: string | null;
  maxWatchlists: number;
  maxAlerts: number;
  maxSeats: number;
}

export interface CheckoutResult {
  provider: 'RAZORPAY' | 'STRIPE';
  transactionId: number;
  orderId: string | null;
  keyId: string | null;
  amountMinor: number;
  currency: string;
  checkoutUrl: string | null;
  planCode: string;
  planName: string;
  email: string | null;
}

export type TransactionStatus = 'CREATED' | 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'REFUNDED';

export interface PaymentTransaction {
  id: number;
  planCode: string;
  planName: string;
  kind: string;
  provider: string;
  country: string;
  currency: string;
  amountMinor: number;
  refundedAmountMinor: number;
  status: TransactionStatus;
  failureReason: string | null;
  createdAt: string;
  invoiceId: number | null;
}

export interface Invoice {
  id: number;
  invoiceNumber: string;
  transactionId: number;
  planName: string;
  amountMinor: number;
  currency: string;
  country: string;
  provider: string;
  customerEmail: string;
  periodStart: string | null;
  periodEnd: string | null;
  issuedAt: string;
}

export interface AdminTransaction {
  id: number;
  userId: number;
  userEmail: string;
  planCode: string;
  kind: string;
  provider: string;
  currency: string;
  amountMinor: number;
  refundedAmountMinor: number;
  status: TransactionStatus;
  createdAt: string;
}

export interface AdminSubscription {
  id: number;
  userId: number;
  userEmail: string;
  planCode: string;
  status: SubscriptionStatus;
  provider: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
}

export const fetchPlans = () =>
  apiFetch<PlansResponse>('/api/v1/subscriptions/plans', { authenticated: false });
export const fetchMySubscription = (timeoutMs?: number) =>
  apiFetch<MySubscription>('/api/v1/subscriptions/me', { timeoutMs });
export const cancelSubscription = () =>
  apiFetch<MySubscription>('/api/v1/subscriptions/cancel', { method: 'POST' });
export const downgradeSubscription = (planCode: string) =>
  apiFetch<MySubscription>('/api/v1/subscriptions/downgrade', { method: 'POST', body: { planCode } });
export const createRazorpayOrder = (planCode: string, country: CountryCode) =>
  apiFetch<CheckoutResult>('/api/v1/payments/razorpay/order', { method: 'POST', body: { planCode, country } });
export const createStripeCheckout = (planCode: string, country: CountryCode) =>
  apiFetch<CheckoutResult>('/api/v1/payments/stripe/checkout', { method: 'POST', body: { planCode, country } });
export const verifyRazorpayPayment = (payload: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}) => apiFetch<PaymentTransaction>('/api/v1/payments/razorpay/verify', { method: 'POST', body: payload });
export const fetchTransaction = (id: number) =>
  apiFetch<PaymentTransaction>(`/api/v1/payments/transactions/${id}`);
export const fetchPaymentHistory = () => apiFetch<PaymentTransaction[]>('/api/v1/payments/history');
export const fetchInvoice = (id: number) => apiFetch<Invoice>(`/api/v1/payments/invoices/${id}`);
export const adminFetchTransactions = () => apiFetch<AdminTransaction[]>('/api/v1/admin/billing/transactions');
export const adminFetchSubscriptions = () => apiFetch<AdminSubscription[]>('/api/v1/admin/billing/subscriptions');
export const adminRefund = (id: number) =>
  apiFetch<{ refunded: boolean }>(`/api/v1/admin/billing/transactions/${id}/refund`, { method: 'POST', body: {} });
export const adminSetPrices = (code: string, prices: { inrAmountMinor?: number; usdAmountMinor?: number }) =>
  apiFetch<{ updated: boolean }>(`/api/v1/admin/billing/plans/${code}/prices`, { method: 'PUT', body: prices });

/** Formats an amount stored in minor units (paise / cents). */
export function formatMinor(amountMinor: number, currency: string): string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: amountMinor % 100 === 0 ? 0 : 2,
  }).format(amountMinor / 100);
}

export function formatDate(iso: string | null): string {
  if (!iso) {
    return '—';
  }
  return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function planPriceMinor(plan: BillingPlan, country: CountryCode): number | null {
  return country === 'IN' ? plan.inrAmountMinor : plan.usdAmountMinor;
}

// ---------------------------------------------------------------- Razorpay Checkout loader

interface RazorpayInstance {
  open: () => void;
  on: (event: string, handler: (response: { error?: { description?: string } }) => void) => void;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: { email?: string };
  theme?: { color?: string };
  handler: (response: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => void;
  modal?: { ondismiss?: () => void };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

export type { RazorpayOptions, RazorpayInstance };

export function loadRazorpayScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Could not load Razorpay Checkout.'));
    document.body.appendChild(script);
  });
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'Something went wrong. Please try again.';
}
