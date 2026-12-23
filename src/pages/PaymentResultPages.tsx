import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { errorMessage, fetchTransaction, formatMinor, type PaymentTransaction } from '../lib/billing';
import type { AppRoute } from '../types/veylora';

interface ResultPageProps {
  onNavigate: (route: AppRoute) => void;
}

function queryParam(name: string): string | null {
  return new URLSearchParams(window.location.search).get(name);
}

const FINAL = ['SUCCEEDED', 'FAILED', 'REFUNDED'];

export function PaymentSuccessPage({ onNavigate }: ResultPageProps) {
  const { user, authReady } = useAuth();
  const txId = Number(queryParam('tx'));
  const [tx, setTx] = useState<PaymentTransaction | null>(null);
  const [error, setError] = useState('');
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!txId || !authReady || !user) {
      return;
    }
    let stopped = false;
    let tries = 0;
    let timer: number | undefined;

    const poll = async () => {
      try {
        const latest = await fetchTransaction(txId);
        if (stopped) {
          return;
        }
        setTx(latest);
        setError('');
        if (FINAL.includes(latest.status)) {
          return;
        }
      } catch (e: unknown) {
        if (!stopped) {
          setError(errorMessage(e));
        }
      }
      tries += 1;
      if (tries >= 20) {
        if (!stopped) {
          setTimedOut(true);
        }
        return;
      }
      timer = window.setTimeout(() => void poll(), 3000);
    };
    void poll();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [txId, authReady, user]);

  const paid = tx?.status === 'SUCCEEDED';
  const failed = tx?.status === 'FAILED';

  return (
    <div className="bg-[#F8FAFC] py-14">
      <div className="max-w-xl mx-auto px-6">
        <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-5 text-center">
          {paid ? (
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
          ) : failed ? (
            <XCircle className="w-10 h-10 text-red-600 mx-auto" />
          ) : (
            <Clock className="w-10 h-10 text-amber-600 mx-auto" />
          )}
          <h1 className="text-2xl font-bold text-slate-900">
            {paid ? 'Payment confirmed' : failed ? 'Payment failed' : 'Confirming your payment'}
          </h1>

          {!txId && <p className="text-sm text-slate-600">No payment reference was found.</p>}
          {txId > 0 && !tx && !error && (
            <p className="text-sm text-slate-600 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Checking with the server…
            </p>
          )}
          {tx && (
            <div className="text-sm text-slate-700 space-y-1">
              <p>
                {tx.planName} plan · {formatMinor(tx.amountMinor, tx.currency)} <StatusBadge status={tx.status} />
              </p>
              {!FINAL.includes(tx.status) && !timedOut && (
                <p className="text-slate-600">
                  Your bank or provider is still confirming. This page updates automatically.
                </p>
              )}
              {failed && tx.failureReason && <p className="text-slate-600">{tx.failureReason}</p>}
            </div>
          )}
          {timedOut && !tx && (
            <p className="text-sm text-slate-600">
              We could not confirm the payment yet. If money was deducted, your subscription activates automatically
              once the provider confirms it. Check your payment history in a few minutes.
            </p>
          )}
          {timedOut && tx && !FINAL.includes(tx.status) && (
            <p className="text-sm text-slate-600">
              Still pending. If money was deducted, your subscription activates automatically once confirmed.
            </p>
          )}
          {error && !tx && <p className="text-sm text-red-800">{error}</p>}

          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/subscription')}
              className="px-4 py-2.5 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F]"
            >
              View subscription
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/payments')}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200/70"
            >
              Payment history
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PaymentFailurePage({ onNavigate }: ResultPageProps) {
  const reason = (queryParam('reason') ?? '').slice(0, 120);
  return (
    <div className="bg-[#F8FAFC] py-14">
      <div className="max-w-xl mx-auto px-6">
        <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-5 text-center">
          <XCircle className="w-10 h-10 text-red-600 mx-auto" />
          <h1 className="text-2xl font-bold text-slate-900">Payment not completed</h1>
          <p className="text-sm text-slate-600">
            {reason || 'The payment was cancelled or declined.'} You have not been charged for a subscription.
            If money was deducted, it is refunded by your bank or provider automatically.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/pricing')}
              className="px-4 py-2.5 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F]"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/payments')}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200/70"
            >
              Payment history
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
