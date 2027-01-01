import { useEffect, useState } from 'react';
import { AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import { CountrySwitchBar } from '../components/CountrySwitchBar';
import { useAuth } from '../context/AuthContext';
import {
  createRazorpayOrder,
  createStripeCheckout,
  errorMessage,
  fetchPlans,
  formatMinor,
  loadRazorpayScript,
  planPriceMinor,
  verifyRazorpayPayment,
  type PlansResponse,
} from '../lib/billing';
import type { AppRoute } from '../types/veylora';

interface CheckoutPageProps {
  planCode: string;
  onNavigate: (route: AppRoute) => void;
}

export function CheckoutPage({ planCode, onNavigate }: CheckoutPageProps) {
  const { user, authReady, selectedCountry } = useAuth();
  const [plans, setPlans] = useState<PlansResponse | null>(null);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchPlans()
      .then(setPlans)
      .catch((e: unknown) => setLoadError(errorMessage(e)));
  }, []);

  const plan = plans?.plans.find((p) => p.code === planCode.toUpperCase());
  const amount = plan ? planPriceMinor(plan, selectedCountry) : null;
  const currency = selectedCountry === 'IN' ? 'INR' : 'USD';
  const useRazorpay = selectedCountry === 'IN' || (!plans?.stripeAvailable && Boolean(plans?.razorpayUsdAvailable));
  const providerName = useRazorpay ? 'Razorpay' : 'Stripe';
  const providerReady =
    selectedCountry === 'IN' ? plans?.razorpayAvailable : plans?.stripeAvailable || plans?.razorpayUsdAvailable;
  const canPay = Boolean(user?.emailVerified && plan && amount && amount > 0 && providerReady);

  function goTo(path: string, route: AppRoute) {
    window.history.pushState({}, '', path);
    onNavigate(route);
  }

  async function pay() {
    if (!plan) {
      return;
    }
    setError('');
    setBusy(true);
    try {
      if (useRazorpay) {
        const order = await createRazorpayOrder(plan.code, selectedCountry);
        await loadRazorpayScript();
        if (!window.Razorpay || !order.orderId || !order.keyId) {
          throw new Error('Checkout is unavailable right now. Please try again later.');
        }
        const checkout = new window.Razorpay({
          key: order.keyId,
          amount: order.amountMinor,
          currency: order.currency,
          name: 'PulseStocks AI 360 by APPLETTEK',
          description: `${order.planName} plan — 1 month`,
          order_id: order.orderId,
          prefill: { email: order.email ?? undefined },
          theme: { color: '#0F172A' },
          handler: (response) => {
            void verifyRazorpayPayment({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            }).finally(() =>
              goTo(`/payment-success?tx=${order.transactionId}`, '/payment-success'),
            );
          },
          modal: { ondismiss: () => setBusy(false) },
        });
        checkout.on('payment.failed', (response) => {
          const reason = encodeURIComponent((response.error?.description ?? 'Payment failed').slice(0, 120));
          goTo(`/payment-failure?tx=${order.transactionId}&reason=${reason}`, '/payment-failure');
        });
        checkout.open();
      } else {
        const session = await createStripeCheckout(plan.code, 'US');
        if (!session.checkoutUrl) {
          throw new Error('Checkout is unavailable right now. Please try again later.');
        }
        window.location.assign(session.checkoutUrl);
      }
    } catch (e: unknown) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <div className="bg-[#F8FAFC] py-14">
      <div className="max-w-2xl mx-auto px-6 space-y-6">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Checkout</h1>

        {loadError && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-900 flex gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}
        {!plans && !loadError && (
          <p className="text-sm text-slate-600 flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading plan details. The server may take up to a minute to wake up.
          </p>
        )}
        {plans && !plans.livePaymentsEnabled && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-950">
            Payments are in test mode. No real money is charged, and paid subscriptions are not yet
            commercially available.
          </div>
        )}
        {plans && !plan && (
          <p className="text-sm text-slate-700">That plan was not found. Please choose a plan from the pricing page.</p>
        )}

        {plan && (
          <div className="bg-white border border-slate-200 rounded-xl p-7 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">{plan.name} plan</h2>
                <p className="text-sm text-slate-600 mt-1">{plan.description}</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                  {amount ? formatMinor(amount, currency) : '—'}
                </p>
                <p className="text-xs text-slate-500">per month</p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-500">Review country and currency</p>
              <CountrySwitchBar />
              <p className="text-xs text-slate-600">
                Payments for {selectedCountry === 'IN' ? 'India (INR)' : 'the United States (USD)'} are processed by{' '}
                {providerName}. PulseStocks AI 360 never sees or stores your card number or CVV.
              </p>
            </div>

            {!user && (
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="w-full px-4 py-2.5 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F]"
              >
                Sign in to continue
              </button>
            )}
            {authReady && user && !user.emailVerified && (
              <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
                Verify your email address before subscribing.
              </p>
            )}
            {user && !providerReady && (
              <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
                {providerName} checkout is not enabled yet for this country.
              </p>
            )}
            {user && providerReady && (!amount || amount <= 0) && (
              <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
                Pricing for this plan is not available in {currency} yet.
              </p>
            )}
            {error && (
              <p className="text-sm text-red-900 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>
            )}

            {user && (
              <button
                type="button"
                disabled={!canPay || busy}
                onClick={() => void pay()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                {busy ? 'Opening secure checkout…' : `Pay ${amount ? formatMinor(amount, currency) : ''} securely`}
              </button>
            )}
            <p className="text-xs text-slate-500">
              {useRazorpay
                ? 'Each payment covers one month. Renew from your subscription page before it ends.'
                : 'Your card is charged monthly until you cancel. Cancel any time from your subscription page.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
