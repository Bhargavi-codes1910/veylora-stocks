import { useEffect, useState } from 'react';
import { AlertCircle, Check, Loader2 } from 'lucide-react';
import { CountrySwitchBar } from '../components/CountrySwitchBar';
import { useAuth } from '../context/AuthContext';
import { errorMessage, fetchPlans, formatMinor, planPriceMinor, type PlansResponse } from '../lib/billing';
import { REGION_CONFIGS } from '../lib/region';
import type { AppRoute } from '../types/veylora';

interface PricingPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function PricingPage({ onNavigate }: PricingPageProps) {
  const { selectedCountry, user } = useAuth();
  const region = REGION_CONFIGS[selectedCountry];
  const [catalog, setCatalog] = useState<PlansResponse | null>(null);
  const [catalogError, setCatalogError] = useState('');

  useEffect(() => {
    fetchPlans()
      .then(setCatalog)
      .catch((e: unknown) => setCatalogError(errorMessage(e)));
  }, []);

  const currency = selectedCountry === 'IN' ? 'INR' : 'USD';
  const gatewayReady =
    selectedCountry === 'IN'
      ? catalog?.razorpayAvailable
      : catalog?.stripeAvailable || catalog?.razorpayUsdAvailable;

  return (
    <div className="bg-[#F8FAFC] py-14">
      <div className="max-w-6xl mx-auto px-6 space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="text-xs font-medium text-slate-500">
              Transparent Regional Pricing · India & United States
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Currency-aware plans for {region.countryName} ({region.currency})
            </h1>
            <p className="text-base text-slate-600">
              Switch between India (INR) and United States (USD) to preview regional
              subscription plans and payment gateway architecture.
            </p>
          </div>
          <CountrySwitchBar />
        </div>

        {catalog && !catalog.livePaymentsEnabled && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-950">
            Payments are in test mode. No real money is charged, and paid subscriptions are not yet
            commercially available.
          </div>
        )}
        {catalog && !gatewayReady && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex items-start gap-3.5">
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <p className="text-sm text-amber-950">
              Online checkout for {region.countryName} is not enabled yet. You can keep using the free plan.
            </p>
          </div>
        )}
        {catalogError && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-sm text-red-900">
            Plans could not be loaded: {catalogError}
          </div>
        )}
        {!catalog && !catalogError && (
          <p className="text-sm text-slate-600 flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading plans. The server may take up to a minute to wake up.
          </p>
        )}

        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {(catalog?.plans ?? []).map((plan) => {
            const amount = planPriceMinor(plan, selectedCountry);
            const isFree = plan.code === 'FREE';
            const priced = amount !== null && amount > 0;
            return (
              <div
                key={plan.code}
                className="bg-white border border-slate-200 rounded-xl p-7 flex flex-col justify-between"
              >
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">{plan.name}</h2>
                  <p className="mt-1 text-xs text-slate-500">{plan.description}</p>
                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="text-3xl font-bold text-slate-900 font-mono tabular-nums">
                      {isFree || priced ? formatMinor(amount ?? 0, currency) : '—'}
                    </span>
                    <span className="text-xs text-slate-500">/ month</span>
                  </div>
                  <p className="mt-2 text-xs font-medium text-slate-600">
                    {plan.maxWatchlists} watchlists · {plan.maxAlerts} alerts
                    {plan.maxSeats > 1 ? ` · ${plan.maxSeats} seats` : ''}
                  </p>
                  <ul className="mt-5 pt-5 border-t border-slate-100 space-y-2.5 text-sm text-slate-700">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#1E3A5F] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7">
                  {isFree ? (
                    <button
                      type="button"
                      onClick={() => onNavigate(user ? '/dashboard' : '/register')}
                      className="w-full px-4 py-2.5 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F] transition-colors"
                    >
                      {user ? 'Open Dashboard' : 'Start Free'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={Boolean(user) && (!priced || !gatewayReady)}
                      onClick={() =>
                        onNavigate(user ? (`/checkout/${plan.code}` as AppRoute) : '/login')
                      }
                      className="w-full px-4 py-2.5 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {!user
                        ? 'Sign in to subscribe'
                        : !priced
                          ? `Not available in ${currency} yet`
                          : !gatewayReady
                            ? 'Checkout not enabled yet'
                            : `Choose ${plan.name}`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Architecture: Razorpay (IN and US) and US Zelle Policy */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-7 space-y-4">
            <h2 className="text-xl font-semibold text-slate-900">
              Subscription Gateway Architecture
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              PulseStocks AI 360 uses hosted checkout and tokenized payment methods—never
              collecting or storing raw card numbers or CVV values.
            </p>
            <div className="space-y-3 pt-2 text-sm">
              <div className="border border-slate-200 rounded-lg p-4">
                <p className="font-semibold text-slate-900">
                  United States Monthly Billing — Razorpay
                </p>
                <p className="mt-1 text-slate-600 text-xs leading-relaxed">
                  Card payments in US dollars through Razorpay Checkout, once international
                  payments are enabled on our Razorpay account. Each payment covers one month
                  and is confirmed on the server with a verified signature and signed webhooks.
                </p>
              </div>
              <div className="border border-slate-200 rounded-lg p-4">
                <p className="font-semibold text-slate-900">
                  India Monthly Billing — Razorpay
                </p>
                <p className="mt-1 text-slate-600 text-xs leading-relaxed">
                  UPI, cards and netbanking through Razorpay Checkout. Each payment
                  covers one month and is verified on the server with an HMAC-SHA256
                  signature and signed webhooks. Renew before your period ends.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-7 space-y-4">
            <h2 className="text-xl font-semibold text-slate-900">
              US Zelle Manual Payment Policy
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Zelle does not support automatic recurring subscription billing.
              PulseStocks AI 360 never hardcodes personal phone numbers or payment handles in
              client source code.
            </p>
            <ul className="space-y-2.5 text-sm text-slate-700 pt-1">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#1E3A5F] shrink-0 mt-0.5" />
                <span>
                  Disabled by default until an administrator explicitly configures and
                  enables a verified business Zelle account in Firestore.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#1E3A5F] shrink-0 mt-0.5" />
                <span>
                  Manual transfers enter a `PENDING_ADMIN_VERIFICATION` queue and
                  never activate subscriptions automatically based on user claims or screenshots.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#1E3A5F] shrink-0 mt-0.5" />
                <span>
                  Signed-in US customers can view manual instructions inside the
                  Dashboard Billing tab only once enabled by an administrator.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
