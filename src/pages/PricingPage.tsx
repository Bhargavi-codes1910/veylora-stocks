import { AlertCircle, Check, Lock } from 'lucide-react';
import { CountrySwitchBar } from '../components/CountrySwitchBar';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, REGION_CONFIGS, VEYLORA_PLANS } from '../lib/region';
import type { AppRoute } from '../types/veylora';

interface PricingPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function PricingPage({ onNavigate }: PricingPageProps) {
  const { selectedCountry, user } = useAuth();
  const region = REGION_CONFIGS[selectedCountry];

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

        {/* Payments Disabled Honest Notice */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex items-start gap-3.5">
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-950 space-y-1">
            <p className="font-semibold">
              Live Payment Processing Disabled Pending Business & Compliance Verification
            </p>
            <p className="text-amber-900 leading-relaxed">
              Veylora is currently in preview. Paid checkout, card tokenization, and
              automated billing remain disabled until merchant accounts, webhook
              secrets, and legal requirements are finalized.
            </p>
          </div>
        </div>

        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {VEYLORA_PLANS.map((plan) => {
            const amount =
              selectedCountry === 'IN' ? plan.inrMonthly : plan.usdMonthly;
            const isFree = amount === 0;
            return (
              <div
                key={plan.id}
                className="bg-white border border-slate-200 rounded-xl p-7 flex flex-col justify-between"
              >
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {plan.name}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">{plan.audience}</p>
                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="text-3xl font-bold text-slate-900 font-mono tabular-nums">
                      {formatCurrency(amount, selectedCountry)}
                    </span>
                    <span className="text-xs text-slate-500">/ month</span>
                  </div>
                  <p className="mt-2 text-xs font-medium text-slate-600">
                    {plan.limits}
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
                      {user ? 'Active in Dashboard' : 'Start Free Preview'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigate(user ? '/dashboard' : '/login')}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200/70 transition-colors"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>
                        {selectedCountry === 'US'
                          ? 'Preview Billing Status'
                          : 'Checkout Disabled (Preview)'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Architecture: Stripe (US), Razorpay (IN), and US Zelle Policy */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-7 space-y-4">
            <h2 className="text-xl font-semibold text-slate-900">
              Subscription Gateway Architecture
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Veylora uses hosted checkout and tokenized payment methods—never
              collecting or storing raw card numbers or CVV values.
            </p>
            <div className="space-y-3 pt-2 text-sm">
              <div className="border border-slate-200 rounded-lg p-4">
                <p className="font-semibold text-slate-900">
                  United States Recurring Billing — Stripe (Evaluated)
                </p>
                <p className="mt-1 text-slate-600 text-xs leading-relaxed">
                  Hosted Stripe Checkout + Customer Portal, signed server-side webhook
                  verification (`invoice.paid`, `customer.subscription.updated`,
                  `invoice.payment_failed`), dunning & cancellation handling.
                </p>
              </div>
              <div className="border border-slate-200 rounded-lg p-4">
                <p className="font-semibold text-slate-900">
                  India Recurring Billing — Razorpay (Evaluated)
                </p>
                <p className="mt-1 text-slate-600 text-xs leading-relaxed">
                  RBI-compliant e-Mandate / UPI AutoPay / tokenized cards via
                  Razorpay Subscriptions with HMAC-SHA256 server webhook verification.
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
              Veylora never hardcodes personal phone numbers or payment handles in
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
