import { useEffect, useState } from 'react';
import { ArrowRight, Globe2, Lock, ShieldCheck } from 'lucide-react';
import { CountrySwitchBar } from '../components/CountrySwitchBar';
import { useAuth } from '../context/AuthContext';
import { fetchPlans, type BillingPlan } from '../lib/billing';
import {
  formatCurrency,
  getExchangeSessionState,
  REGION_CONFIGS,
  VEYLORA_PLANS,
} from '../lib/region';
import type { AppRoute } from '../types/veylora';

interface LandingPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  const { user, selectedCountry } = useAuth();
  const [now, setNow] = useState(() => new Date());
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [livePro, setLivePro] = useState<BillingPlan | null>(null);

  // Prices come from the same plan catalog as the Pricing page, so they cannot disagree.
  useEffect(() => {
    fetchPlans()
      .then((res) => setLivePro(res.plans.find((p) => p.code === 'PRO') ?? null))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const inState = getExchangeSessionState(now, 'IN');
  const usState = getExchangeSessionState(now, 'US');
  const activeRegion = REGION_CONFIGS[selectedCountry];
  const proPlan = VEYLORA_PLANS.find((p) => p.id === 'PRO')!;

  return (
    <div className="bg-[#F8FAFC]">
      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-6 pt-12 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                <span>PulseStocks AI 360 Platform</span>
                <span aria-hidden="true">·</span>
                <span>A product by APPLETTEK</span>
                <span aria-hidden="true">·</span>
                <span>India & United States</span>
              </div>

              <h1 className="text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.1] font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Cross-border financial clarity built for India and US investors.
              </h1>

              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                Organize multi-currency holdings, track NSE/BSE and NYSE/NASDAQ
                trading schedules in real time, and govern team access with
                verified identity and role-based controls.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate(user ? '/dashboard' : '/register')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{user ? 'Open Protected Dashboard' : 'Create Free Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/security')}
                  className="inline-flex items-center px-5 py-3 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                >
                  Review Security Architecture
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <CountrySwitchBar />
              <span className="text-xs text-slate-500">
                Active currency: <strong className="text-slate-800">{activeRegion.currency}</strong> ({activeRegion.timezoneLabel})
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[320px] rounded-xl overflow-hidden border border-slate-200 bg-slate-900 relative">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/hero_veylora_architecture_1797141128968.jpg"
                  alt="Modern architectural financial office overlooking skyline"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-950 flex flex-col justify-end p-8">
                  <Globe2 className="w-8 h-8 text-slate-300 mb-3" />
                  <p className="text-white font-semibold">PulseStocks AI 360 Institutional Workspace</p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent p-6">
                <p className="text-xs text-slate-200">
                  Dual-Region Workspace · {activeRegion.primaryExchanges} ·{' '}
                  {formatCurrency(
                    selectedCountry === 'IN' ? proPlan.inrMonthly : proPlan.usdMonthly,
                    selectedCountry,
                  )}
                  /mo Pro plan preview
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 2-region Exchange & Market Timezone Strip */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500 flex items-center gap-2">
                <span>India Markets</span>
                <span aria-hidden="true">·</span>
                <span>NSE / BSE (INR)</span>
              </div>
              <p className="mt-1 text-lg font-semibold text-slate-900 font-mono tabular-nums">
                {inState.timeString} <span className="text-xs font-sans font-normal text-slate-500">IST</span>
              </p>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {inState.dateString} · Regular session {REGION_CONFIGS.IN.marketHoursLabel}
              </p>
            </div>
            <div className="text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md px-3 py-1.5 self-start sm:self-center">
              {inState.sessionStatusLabel}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500 flex items-center gap-2">
                <span>United States Markets</span>
                <span aria-hidden="true">·</span>
                <span>NYSE / NASDAQ (USD)</span>
              </div>
              <p className="mt-1 text-lg font-semibold text-slate-900 font-mono tabular-nums">
                {usState.timeString} <span className="text-xs font-sans font-normal text-slate-500">ET</span>
              </p>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {usState.dateString} · Regular session {REGION_CONFIGS.US.marketHoursLabel}
              </p>
            </div>
            <div className="text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md px-3 py-1.5 self-start sm:self-center">
              {usState.sessionStatusLabel}
            </div>
          </div>
        </div>
        <p className="mt-2.5 text-xs text-slate-500">
          Market clocks reflect authoritative IST and ET exchange schedules. Production live price feeds are disabled until exchange data licensing is enabled.
        </p>
      </section>

      {/* Capabilities Asymmetric Bento Grid */}
      <section className="max-w-6xl mx-auto px-6 py-14 border-t border-slate-200">
        <div className="max-w-2xl mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Designed for regional precision and strict data ownership.
          </h2>
          <p className="mt-2 text-slate-600">
            Every layer of PulseStocks AI 360 separates regional financial preferences, verified identity, and audit accountability.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-7 flex flex-col justify-between">
            <div>
              <span className="text-xs font-medium text-slate-500">
                01. India & United States Experience
              </span>
              <h3 className="mt-2 text-xl font-semibold text-slate-900">
                Currency-native pricing and locale-accurate reporting
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-xl">
                Switch seamlessly between India (INR ₹ · IST · en-IN date formatting) and the United States (USD $ · ET · en-US formatting). Account settings persist securely per verified user profile.
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">India Pro Tier</p>
                <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(livePro ? livePro.inrAmountMinor / 100 : proPlan.inrMonthly, 'IN')} / month
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">United States Pro Tier</p>
                <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(
                    livePro && livePro.usdAmountMinor !== null ? livePro.usdAmountMinor / 100 : proPlan.usdMonthly,
                    'US',
                  )}{' '}
                  / month
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">
                  02. Identity & RBAC
                </span>
                <Lock className="w-4 h-4 text-[#1E3A5F]" />
              </div>
              <h3 className="mt-2 text-xl font-semibold text-slate-900">
                Verified accounts and role isolation
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Email verification, Google Sign-In, server-verified Firebase ID tokens, and strict USER, SUPPORT, and ADMIN permission boundaries.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/security')}
              className="mt-6 text-sm font-medium text-[#1E3A5F] hover:underline inline-flex items-center gap-1"
            >
              <span>Inspect security checklist</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-7">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                03. Transparent Billing Architecture
              </span>
              <ShieldCheck className="w-4 h-4 text-[#1E3A5F]" />
            </div>
            <h3 className="mt-2 text-lg font-semibold text-slate-900">
              Compliance before checkout
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Live payment processing remains disabled until gateway onboarding and legal checks finish. Razorpay (India and US) and admin-verified Zelle workflows are documented without exposing personal identifiers.
            </p>
          </div>

          <div className="md:col-span-2 bg-[#0F172A] text-white rounded-xl p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2 max-w-lg">
              <h3 className="text-xl font-semibold">
                Ready to configure your PulseStocks AI 360 account?
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Register with Email & Password or sign in with Google. Your regional preferences and protected dashboard are isolated to your verified account.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate(user ? '/dashboard' : '/register')}
                className="px-4 py-2.5 text-sm font-medium bg-white text-slate-900 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                {user ? 'Go to Dashboard' : 'Create Account'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/pricing')}
                className="px-4 py-2.5 text-sm font-medium text-white border border-slate-700 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                View Pricing
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
