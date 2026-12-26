import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import {
  cancelSubscription,
  downgradeSubscription,
  errorMessage,
  fetchMySubscription,
  fetchPlans,
  formatDate,
  type BillingPlan,
  type MySubscription,
} from '../lib/billing';
import type { AppRoute } from '../types/veylora';

interface SubscriptionPageProps {
  onNavigate: (route: AppRoute) => void;
}

type Confirm = { kind: 'cancel' } | { kind: 'downgrade'; code: string } | null;

export function SubscriptionPage({ onNavigate }: SubscriptionPageProps) {
  const { user, authReady, profile } = useAuth();
  const [sub, setSub] = useState<MySubscription | null>(null);
  const [plans, setPlans] = useState<BillingPlan[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<Confirm>(null);

  const load = useCallback(async () => {
    try {
      const [mine, catalog] = await Promise.all([fetchMySubscription(), fetchPlans()]);
      setSub(mine);
      setPlans(catalog.plans);
      setError('');
    } catch (e: unknown) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    if (authReady && user) {
      void load();
    }
  }, [authReady, user, load]);

  async function run(action: () => Promise<MySubscription>, success: string) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      setSub(await action());
      setNotice(success);
      setConfirm(null);
    } catch (e: unknown) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (authReady && !user) {
    return (
      <div className="bg-[#F8FAFC] py-14">
        <div className="max-w-xl mx-auto px-6 text-center space-y-4">
          <p className="text-sm text-slate-700">Sign in to manage your subscription.</p>
          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="px-4 py-2.5 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F]"
          >
            Sign in
          </button>
        </div>
      </div>
    );
  }

  const currentRank = plans.findIndex((p) => p.code === sub?.planCode);
  const higher = plans.filter((p, i) => i > currentRank && p.code !== 'FREE');
  const lower = plans.filter((p, i) => i < currentRank);
  const isPaid = sub !== null && sub.planCode !== 'FREE' && sub.entitled;
  const canChange = isPaid && sub.status !== 'CANCELLED';
  const staff = profile?.role === 'ADMIN' || profile?.role === 'SUPPORT';

  return (
    <div className="bg-[#F8FAFC] py-14">
      <div className="max-w-3xl mx-auto px-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Subscription</h1>
          <button
            type="button"
            onClick={() => onNavigate('/payments')}
            className="px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            Payment history
          </button>
        </div>

        {error && <p className="text-sm text-red-900 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}
        {notice && <p className="text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg p-3">{notice}</p>}
        {!sub && !error && (
          <p className="text-sm text-slate-600 flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading. The server may take up to a minute to wake up.
          </p>
        )}

        {sub && (
          <div className="bg-white border border-slate-200 rounded-xl p-7 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">Current plan</p>
                <h2 className="text-2xl font-semibold text-slate-900">{sub.planName}</h2>
              </div>
              <StatusBadge status={sub.status} />
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-slate-500">Watchlists / alerts</dt>
                <dd className="text-slate-900">
                  {sub.maxWatchlists} / {sub.maxAlerts}
                </dd>
              </div>
              {isPaid && (
                <>
                  <div>
                    <dt className="text-slate-500">
                      {sub.status === 'CANCELLED' ? 'Access ends' : sub.provider === 'STRIPE' ? 'Next renewal' : 'Paid until'}
                    </dt>
                    <dd className="text-slate-900">{formatDate(sub.currentPeriodEnd)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Billing</dt>
                    <dd className="text-slate-900">
                      {sub.provider === 'STRIPE' ? 'Stripe, monthly' : 'Razorpay, monthly'} ({sub.currency})
                    </dd>
                  </div>
                  {sub.pendingPlanCode && (
                    <div>
                      <dt className="text-slate-500">Scheduled change</dt>
                      <dd className="text-slate-900">Moves to {sub.pendingPlanCode} at the end of this period</dd>
                    </div>
                  )}
                </>
              )}
            </dl>

            {sub.status === 'PAST_DUE' && (
              <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
                Your last renewal payment failed. Update your payment method with Stripe, or your access will end soon.
              </p>
            )}
            {sub.status === 'EXPIRED' && (
              <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3">
                Your paid subscription has ended. You are on the Free plan.
              </p>
            )}
            {isPaid && sub.provider === 'RAZORPAY' && sub.status === 'ACTIVE' && (
              <button
                type="button"
                onClick={() => onNavigate(`/checkout/${sub.planCode}`)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200/70"
              >
                Renew for another month
              </button>
            )}
          </div>
        )}

        {sub && (higher.length > 0 || (canChange && lower.length > 0)) && (
          <div className="bg-white border border-slate-200 rounded-xl p-7 space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">Change plan</h2>
            {higher.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">Upgrade</p>
                <div className="flex flex-wrap gap-2">
                  {higher.map((p) => (
                    <button
                      key={p.code}
                      type="button"
                      onClick={() => onNavigate(`/checkout/${p.code}`)}
                      className="px-4 py-2 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F]"
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
                {isPaid && (
                  <p className="text-xs text-slate-500">
                    An upgrade starts a new billing period today. Remaining time on your current plan is not prorated.
                  </p>
                )}
              </div>
            )}
            {canChange && lower.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">Downgrade at the end of the period</p>
                <div className="flex flex-wrap gap-2">
                  {lower.map((p) => (
                    <button
                      key={p.code}
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirm({ kind: 'downgrade', code: p.code })}
                      className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200/70 disabled:opacity-50"
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {canChange && (
          <div className="bg-white border border-slate-200 rounded-xl p-7 space-y-3">
            <h2 className="text-lg font-semibold text-slate-900">Cancel subscription</h2>
            <p className="text-sm text-slate-600">
              You keep access until the end of your paid period. No refund is issued for the remaining time.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirm({ kind: 'cancel' })}
              className="px-4 py-2 text-sm font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50"
            >
              Cancel subscription
            </button>
          </div>
        )}

        {confirm && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 space-y-3">
            <p className="text-sm text-amber-950">
              {confirm.kind === 'cancel'
                ? 'Cancel your subscription? Access continues until the end of the paid period.'
                : `Downgrade to ${confirm.code} at the end of this period?`}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void (confirm.kind === 'cancel'
                    ? run(cancelSubscription, 'Your subscription will end at the close of the paid period.')
                    : run(() => downgradeSubscription(confirm.code), 'Downgrade scheduled for the end of this period.'))
                }
                className="px-4 py-2 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F] disabled:opacity-50"
              >
                {busy ? 'Working…' : 'Confirm'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirm(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Keep plan
              </button>
            </div>
          </div>
        )}

        {staff && (
          <button
            type="button"
            onClick={() => onNavigate('/admin/billing')}
            className="text-sm font-medium text-[#1E3A5F] underline"
          >
            Admin billing
          </button>
        )}
      </div>
    </div>
  );
}
