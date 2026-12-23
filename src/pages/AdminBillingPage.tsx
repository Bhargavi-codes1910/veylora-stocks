import { useCallback, useEffect, useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import {
  adminFetchSubscriptions,
  adminFetchTransactions,
  adminRefund,
  adminSetPrices,
  errorMessage,
  formatDate,
  formatMinor,
  type AdminSubscription,
  type AdminTransaction,
} from '../lib/billing';
import type { AppRoute } from '../types/veylora';

interface AdminBillingPageProps {
  onNavigate: (route: AppRoute) => void;
}

const PAID_PLANS = ['PRO', 'PREMIUM', 'TEAMS'];

export function AdminBillingPage({ onNavigate }: AdminBillingPageProps) {
  const { user, authReady } = useAuth();
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [subscriptions, setSubscriptions] = useState<AdminSubscription[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [refundId, setRefundId] = useState<number | null>(null);
  const [planCode, setPlanCode] = useState('PRO');
  const [usd, setUsd] = useState('');

  const load = useCallback(async () => {
    try {
      const [tx, subs] = await Promise.all([adminFetchTransactions(), adminFetchSubscriptions()]);
      setTransactions(tx);
      setSubscriptions(subs);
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

  async function refund(id: number) {
    setNotice('');
    try {
      await adminRefund(id);
      setNotice(`Refund requested for payment #${id}.`);
      setRefundId(null);
      await load();
    } catch (e: unknown) {
      setError(errorMessage(e));
    }
  }

  async function saveUsd() {
    setNotice('');
    const dollars = Number(usd);
    if (!Number.isFinite(dollars) || dollars <= 0) {
      setError('Enter a USD price greater than 0.');
      return;
    }
    try {
      await adminSetPrices(planCode, { usdAmountMinor: Math.round(dollars * 100) });
      setNotice(`USD price for ${planCode} saved.`);
      setUsd('');
      setError('');
    } catch (e: unknown) {
      setError(errorMessage(e));
    }
  }

  return (
    <div className="bg-[#F8FAFC] py-14">
      <div className="max-w-6xl mx-auto px-6 space-y-8">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Admin billing</h1>
          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            className="px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            Dashboard
          </button>
        </div>
        {error && <p className="text-sm text-red-900 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}
        {notice && <p className="text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg p-3">{notice}</p>}

        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">USD plan prices (Stripe)</h2>
          <p className="text-xs text-slate-600">
            Set your own USD price per month. Stripe checkout stays unavailable for a plan until it has a USD price.
          </p>
          <div className="flex flex-wrap gap-2 items-center">
            <select
              value={planCode}
              onChange={(e) => setPlanCode(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
            >
              {PAID_PLANS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input
              value={usd}
              onChange={(e) => setUsd(e.target.value)}
              inputMode="decimal"
              placeholder="USD per month"
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm w-40"
            />
            <button
              type="button"
              onClick={() => void saveUsd()}
              className="px-4 py-2 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F]"
            >
              Save
            </button>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <h2 className="text-lg font-semibold text-slate-900 px-6 pt-6">Payments</h2>
          <table className="w-full text-sm mt-3">
            <thead>
              <tr className="text-left text-xs text-slate-500 border-b border-slate-200">
                <th className="px-4 py-3 font-medium">#</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Plan</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3">{t.id}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(t.createdAt)}</td>
                  <td className="px-4 py-3">{t.userEmail}</td>
                  <td className="px-4 py-3">{t.planCode} · {t.provider.toLowerCase()}</td>
                  <td className="px-4 py-3 font-mono tabular-nums whitespace-nowrap">{formatMinor(t.amountMinor, t.currency)}</td>
                  <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {t.status === 'SUCCEEDED' &&
                      (refundId === t.id ? (
                        <span className="flex gap-2">
                          <button type="button" onClick={() => void refund(t.id)} className="text-red-800 underline">Confirm refund</button>
                          <button type="button" onClick={() => setRefundId(null)} className="text-slate-600 underline">Cancel</button>
                        </span>
                      ) : (
                        <button type="button" onClick={() => setRefundId(t.id)} className="text-[#1E3A5F] underline">Refund</button>
                      ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {transactions.length === 0 && !error && <p className="px-6 py-4 text-sm text-slate-600">No payments yet.</p>}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <h2 className="text-lg font-semibold text-slate-900 px-6 pt-6">Subscriptions</h2>
          <table className="w-full text-sm mt-3">
            <thead>
              <tr className="text-left text-xs text-slate-500 border-b border-slate-200">
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Plan</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Provider</th>
                <th className="px-4 py-3 font-medium">Period end</th>
              </tr>
            </thead>
            <tbody>
              {subscriptions.map((s) => (
                <tr key={s.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3">{s.userEmail}</td>
                  <td className="px-4 py-3">{s.planCode}</td>
                  <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                  <td className="px-4 py-3">{s.provider.toLowerCase()}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(s.currentPeriodEnd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {subscriptions.length === 0 && !error && <p className="px-6 py-4 text-sm text-slate-600">No subscriptions yet.</p>}
        </section>
      </div>
    </div>
  );
}
