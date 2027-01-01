import { useEffect, useState } from 'react';
import { Loader2, Printer } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import {
  errorMessage,
  fetchInvoice,
  fetchPaymentHistory,
  formatDate,
  formatMinor,
  type Invoice,
  type PaymentTransaction,
} from '../lib/billing';
import type { AppRoute } from '../types/veylora';

interface PaymentHistoryPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function PaymentHistoryPage({ onNavigate }: PaymentHistoryPageProps) {
  const { user, authReady } = useAuth();
  const [rows, setRows] = useState<PaymentTransaction[] | null>(null);
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authReady || !user) {
      return;
    }
    fetchPaymentHistory()
      .then(setRows)
      .catch((e: unknown) => setError(errorMessage(e)));
  }, [authReady, user]);

  async function openInvoice(id: number) {
    setError('');
    try {
      setInvoice(await fetchInvoice(id));
    } catch (e: unknown) {
      setError(errorMessage(e));
    }
  }

  if (authReady && !user) {
    return (
      <div className="bg-[#F8FAFC] py-14 text-center space-y-4">
        <p className="text-sm text-slate-700">Sign in to see your payments.</p>
        <button
          type="button"
          onClick={() => onNavigate('/login')}
          className="px-4 py-2.5 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F]"
        >
          Sign in
        </button>
      </div>
    );
  }

  return (
    <div className="bg-[#F8FAFC] py-14">
      <div className="max-w-4xl mx-auto px-6 space-y-6">
        <div className="flex items-center justify-between gap-4 print:hidden">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Payment history</h1>
          <button
            type="button"
            onClick={() => onNavigate('/subscription')}
            className="px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            Subscription
          </button>
        </div>

        {error && (
          <p className="text-sm text-red-900 bg-red-50 border border-red-200 rounded-lg p-3 print:hidden">{error}</p>
        )}
        {!rows && !error && (
          <p className="text-sm text-slate-600 flex items-center gap-2 print:hidden">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading. The server may take up to a minute to wake up.
          </p>
        )}
        {rows && rows.length === 0 && (
          <p className="text-sm text-slate-600 print:hidden">No payments yet.</p>
        )}

        {rows && rows.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto print:hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-200">
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Invoice</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-4 py-3 whitespace-nowrap">{formatDate(t.createdAt)}</td>
                    <td className="px-4 py-3">
                      {t.planName}
                      <span className="block text-xs text-slate-500">{t.kind.toLowerCase()} · {t.provider.toLowerCase()}</span>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums whitespace-nowrap">
                      {formatMinor(t.amountMinor, t.currency)}
                      {t.refundedAmountMinor > 0 && (
                        <span className="block text-xs text-slate-500">
                          refunded {formatMinor(t.refundedAmountMinor, t.currency)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={t.status} />
                      {t.failureReason && <span className="block text-xs text-slate-500 mt-1">{t.failureReason}</span>}
                    </td>
                    <td className="px-4 py-3">
                      {t.invoiceId ? (
                        <button
                          type="button"
                          onClick={() => void openInvoice(t.invoiceId as number)}
                          className="text-[#1E3A5F] underline"
                        >
                          View
                        </button>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {invoice && (
          <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-5 print:border-0 print:p-0">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Invoice {invoice.invoiceNumber}</h2>
                <p className="text-sm text-slate-600">Issued {formatDate(invoice.issuedAt)}</p>
              </div>
              <p className="text-sm font-semibold text-slate-900">PulseStocks AI 360 by APPLETTEK</p>
            </div>
            <div className="text-sm text-slate-700 space-y-1">
              <p>Billed to: {invoice.customerEmail}</p>
              <p>Country: {invoice.country}</p>
              <p>Payment provider: {invoice.provider.toLowerCase()}</p>
            </div>
            <table className="w-full text-sm border-t border-slate-200">
              <tbody>
                <tr className="border-b border-slate-100">
                  <td className="py-3">
                    PulseStocks AI 360 {invoice.planName} — monthly subscription
                    <span className="block text-xs text-slate-500">
                      {formatDate(invoice.periodStart)} to {formatDate(invoice.periodEnd)}
                    </span>
                  </td>
                  <td className="py-3 text-right font-mono tabular-nums">
                    {formatMinor(invoice.amountMinor, invoice.currency)}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold">Total paid</td>
                  <td className="py-3 text-right font-semibold font-mono tabular-nums">
                    {formatMinor(invoice.amountMinor, invoice.currency)}
                  </td>
                </tr>
              </tbody>
            </table>
            <div className="flex gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F]"
              >
                <Printer className="w-4 h-4" /> Print / Save as PDF
              </button>
              <button
                type="button"
                onClick={() => setInvoice(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200/70"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
