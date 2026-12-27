import React, { useState } from 'react';
import { Bell, Plus, Trash2 } from 'lucide-react';
import { StockSubNav } from '../components/StockSubNav';
import { AlertLimitError, useStockMonitor } from '../context/StockMonitorContext';
import { DEMO_STOCKS, findDemoStock, formatStockPrice } from '../data/demoStocks';
import type { AppRoute } from '../types/veylora';

interface AlertsPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function AlertsPage({ onNavigate }: AlertsPageProps) {
  const { alerts, createAlert, toggleAlertActive, deleteAlert } = useStockMonitor();

  const [selectedSymbol, setSelectedSymbol] = useState('RELIANCE');
  const [condition, setCondition] = useState<'ABOVE' | 'BELOW'>('ABOVE');
  const [targetPrice, setTargetPrice] = useState('2950');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const selectedStock = findDemoStock(selectedSymbol) ?? DEMO_STOCKS[0];

  const handleSymbolChange = (sym: string) => {
    setSelectedSymbol(sym);
    const s = findDemoStock(sym);
    if (s) {
      setTargetPrice(String(Number((s.demoPrice * 1.03).toFixed(2))));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const num = Number(targetPrice);
    if (!Number.isFinite(num) || num <= 0 || num > 10000000) {
      setFormError('Enter a valid positive target price.');
      return;
    }

    try {
      await createAlert({
        stock: selectedStock,
        condition,
        targetPrice: Number(num.toFixed(2)),
        note,
      });
      setNote('');
    } catch (error) {
      setFormError(
        error instanceof AlertLimitError
          ? error.message
          : 'Could not save the alert. Please try again.',
      );
    }
  };

  return (
    <div className="bg-[#FAF9FF] min-h-[calc(100vh-8rem)]">
      <StockSubNav currentRoute="/alerts" onNavigate={onNavigate} />

      <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-[#5B21B6]">
            Price Threshold Rules · Demonstration Mode
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Price Alerts
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Configure target price alerts in INR or USD. Alert rules are saved for
            demonstration tracking and do not connect to live market push feeds yet.
          </p>
        </div>

        {/* Create Alert Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-violet-200/80 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900 inline-flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#5B21B6]" />
            <span>Create Price Alert</span>
          </h2>
          {formError && (
            <div className="p-3 text-sm bg-red-50 border border-red-200 rounded-lg text-red-800">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label htmlFor="alert-stock" className="block text-xs font-medium text-slate-700">
                Stock
              </label>
              <select
                id="alert-stock"
                value={selectedSymbol}
                onChange={(e) => handleSymbolChange(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-violet-200 rounded-lg bg-white"
              >
                {DEMO_STOCKS.map((s) => (
                  <option key={s.symbol} value={s.symbol}>
                    {s.companyName} ({s.symbol} · {s.currency})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="alert-cond" className="block text-xs font-medium text-slate-700">
                Condition
              </label>
              <select
                id="alert-cond"
                value={condition}
                onChange={(e) => setCondition(e.target.value as 'ABOVE' | 'BELOW')}
                className="mt-1 w-full px-3 py-2 text-sm border border-violet-200 rounded-lg bg-white"
              >
                <option value="ABOVE">Rises above</option>
                <option value="BELOW">Drops below</option>
              </select>
            </div>

            <div>
              <label htmlFor="alert-price" className="block text-xs font-medium text-slate-700">
                Target Price ({selectedStock.currency})
              </label>
              <input
                id="alert-price"
                type="number"
                step="0.01"
                min="0.01"
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-violet-200 rounded-lg font-mono tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="alert-note" className="block text-xs font-medium text-slate-700">
                Note (Optional)
              </label>
              <input
                id="alert-note"
                type="text"
                maxLength={160}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Target memo..."
                className="mt-1 w-full px-3 py-2 text-sm border border-violet-200 rounded-lg"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <p className="text-xs text-slate-500 font-mono tabular-nums">
              Current Demo Reference: {formatStockPrice(selectedStock.demoPrice, selectedStock.currency)}
            </p>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#5B21B6] rounded-lg hover:bg-[#4C1D95] transition-colors"
            >
              Add Price Alert
            </button>
          </div>
        </form>

        {/* Active Alerts List */}
        {alerts.length === 0 ? (
          <div className="bg-white border border-violet-200/80 rounded-xl p-10 text-center space-y-2">
            <Bell className="w-7 h-7 text-[#6D28D9] mx-auto" />
            <h2 className="text-base font-semibold text-slate-900">No price alerts configured</h2>
            <p className="text-sm text-slate-600">
              Use the form above or click Create Alert on any Stock Details page.
            </p>
          </div>
        ) : (
          <div className="bg-white border border-violet-200/80 rounded-xl divide-y divide-violet-100">
            {alerts.map((alert) => {
              const stock = findDemoStock(alert.symbol);
              return (
                <div
                  key={alert.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/stocks/${alert.symbol}`)}
                        className="font-semibold text-[#4C1D95] hover:underline"
                      >
                        {stock?.companyName ?? alert.symbol} ({alert.symbol})
                      </button>
                      <span className="text-slate-500">
                        {alert.condition === 'ABOVE' ? 'rises above' : 'drops below'}
                      </span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {formatStockPrice(alert.targetPrice, alert.currency)}
                      </span>
                    </div>
                    {alert.note && (
                      <p className="text-xs text-slate-600">{alert.note}</p>
                    )}
                    <p className="text-xs text-slate-500">
                      Status: <strong className="text-slate-800">{alert.active ? 'Active (Demo)' : 'Paused'}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleAlertActive(alert.id)}
                      className="px-3 py-1.5 text-xs font-medium text-[#4C1D95] bg-[#F5F3FF] border border-violet-200 rounded-md hover:bg-[#EDE9FE]"
                    >
                      {alert.active ? 'Pause' : 'Resume'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete alert for ${alert.symbol}`}
                      onClick={() => void deleteAlert(alert.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-rose-700 bg-white border border-rose-200 rounded-md hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
