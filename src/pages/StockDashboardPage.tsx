import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Bookmark,
  Compass,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { StockSubNav } from '../components/StockSubNav';
import { useStockMonitor } from '../context/StockMonitorContext';
import { DEMO_STOCKS, findDemoStock, formatStockPrice } from '../data/demoStocks';
import { getExchangeSessionState, REGION_CONFIGS } from '../lib/region';
import type { AppRoute, DemoStock } from '../types/veylora';

interface StockDashboardPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function StockDashboardPage({ onNavigate }: StockDashboardPageProps) {
  const { watchlist, alerts } = useStockMonitor();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const inSession = getExchangeSessionState(now, 'IN');
  const usSession = getExchangeSessionState(now, 'US');

  const watchedStocks = watchlist
    .map((w) => findDemoStock(w.symbol))
    .filter((s): s is DemoStock => Boolean(s));

  const topMovers = [...DEMO_STOCKS]
    .sort((a, b) => Math.abs(b.dailyChangePct) - Math.abs(a.dailyChangePct))
    .slice(0, 4);

  return (
    <div className="bg-[#FAF9FF] min-h-[calc(100vh-8rem)]">
      <StockSubNav currentRoute="/stock-dashboard" onNavigate={onNavigate} />

      <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#5B21B6]">
              PulseStocks AI 360 Market Workspace · Demonstration Overview
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Stock Dashboard
            </h1>
            <p className="text-sm text-slate-600">
              Monitor India (NSE/BSE) and USA (NASDAQ/NYSE) trading windows, your saved
              watchlist, and configured demonstration alerts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/stocks')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#5B21B6] rounded-lg hover:bg-[#4C1D95] transition-colors self-start"
          >
            <Compass className="w-4 h-4" />
            <span>Open Stock Explorer</span>
          </button>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-violet-200/80 rounded-xl p-5">
            <p className="text-xs text-slate-500">Demo Equities Tracked</p>
            <p className="mt-1.5 text-2xl font-mono font-bold text-slate-900 tabular-nums">
              {DEMO_STOCKS.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">NSE · BSE · NASDAQ · NYSE</p>
          </div>
          <div className="bg-white border border-violet-200/80 rounded-xl p-5">
            <p className="text-xs text-slate-500">Watchlist Saved</p>
            <p className="mt-1.5 text-2xl font-mono font-bold text-[#5B21B6] tabular-nums">
              {watchlist.length}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/watchlist')}
              className="mt-1 text-xs font-medium text-[#5B21B6] hover:underline"
            >
              Manage Watchlist
            </button>
          </div>
          <div className="bg-white border border-violet-200/80 rounded-xl p-5">
            <p className="text-xs text-slate-500">Active Price Alerts</p>
            <p className="mt-1.5 text-2xl font-mono font-bold text-[#5B21B6] tabular-nums">
              {alerts.filter((a) => a.active).length}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/alerts')}
              className="mt-1 text-xs font-medium text-[#5B21B6] hover:underline"
            >
              Configure Alerts
            </button>
          </div>
          <div className="bg-white border border-violet-200/80 rounded-xl p-5">
            <p className="text-xs text-slate-500">Market Data Feed</p>
            <p className="mt-1.5 text-lg font-semibold text-slate-900">
              Demonstration Only
            </p>
            <p className="mt-1 text-xs text-slate-500">Live exchange feeds disabled</p>
          </div>
        </div>

        {/* Regional Exchange Session Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border border-violet-200/80 rounded-xl p-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500">India · NSE / BSE (INR)</p>
              <p className="mt-1 text-xl font-mono font-semibold text-slate-900 tabular-nums">
                {inSession.timeString} <span className="text-xs font-sans font-normal text-slate-500">IST</span>
              </p>
              <p className="text-xs text-slate-500 mt-0.5">{REGION_CONFIGS.IN.marketHoursLabel}</p>
            </div>
            <span className="text-xs font-medium text-[#4C1D95] bg-[#F5F3FF] border border-violet-200 rounded-md px-3 py-1.5">
              {inSession.sessionStatusLabel}
            </span>
          </div>

          <div className="bg-white border border-violet-200/80 rounded-xl p-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500">USA · NASDAQ / NYSE (USD)</p>
              <p className="mt-1 text-xl font-mono font-semibold text-slate-900 tabular-nums">
                {usSession.timeString} <span className="text-xs font-sans font-normal text-slate-500">ET</span>
              </p>
              <p className="text-xs text-slate-500 mt-0.5">{REGION_CONFIGS.US.marketHoursLabel}</p>
            </div>
            <span className="text-xs font-medium text-[#4C1D95] bg-[#F5F3FF] border border-violet-200 rounded-md px-3 py-1.5">
              {usSession.sessionStatusLabel}
            </span>
          </div>
        </div>

        {/* Watchlist + Top Demo Movers Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white border border-violet-200/80 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 inline-flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-[#5B21B6]" />
                <span>Saved Watchlist</span>
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('/watchlist')}
                className="text-xs font-medium text-[#5B21B6] hover:underline"
              >
                View all
              </button>
            </div>

            {watchedStocks.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-slate-600">
                  No stocks saved to your watchlist yet.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/stocks')}
                  className="px-3.5 py-2 text-xs font-medium text-[#4C1D95] bg-[#F5F3FF] border border-violet-200 rounded-lg hover:bg-[#EDE9FE]"
                >
                  Browse Stock Explorer
                </button>
              </div>
            ) : (
              <div className="divide-y divide-violet-100">
                {watchedStocks.slice(0, 5).map((s) => (
                  <div
                    key={s.symbol}
                    className="py-3 flex items-center justify-between gap-3 text-sm"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate(`/stocks/${s.symbol}`)}
                      className="text-left hover:underline"
                    >
                      <span className="font-semibold text-slate-900">{s.companyName}</span>
                      <span className="ml-2 font-mono text-xs text-[#5B21B6]">{s.symbol}</span>
                    </button>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatStockPrice(s.demoPrice, s.currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 bg-white border border-violet-200/80 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Notable Demo Reference Movers
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('/stocks')}
                className="text-xs font-medium text-[#5B21B6] hover:underline inline-flex items-center gap-1"
              >
                <span>Explorer</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="divide-y divide-violet-100">
              {topMovers.map((s) => {
                const isPos = s.dailyChangePct >= 0;
                return (
                  <div
                    key={s.symbol}
                    className="py-3 flex items-center justify-between gap-3 text-sm"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate(`/stocks/${s.symbol}`)}
                      className="text-left hover:underline"
                    >
                      <span className="font-semibold text-slate-900">{s.companyName}</span>
                      <span className="ml-2 text-xs text-slate-500">
                        {s.symbol} · {s.exchange}
                      </span>
                    </button>
                    <div className="text-right font-mono tabular-nums">
                      <p className="font-semibold text-slate-900">
                        {formatStockPrice(s.demoPrice, s.currency)}
                      </p>
                      <p
                        className={`text-xs inline-flex items-center gap-1 ${
                          isPos ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {isPos ? (
                          <TrendingUp className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <TrendingDown className="w-3 h-3" aria-hidden="true" />
                        )}
                        <span>
                          {isPos ? '+' : ''}
                          {s.dailyChangePct.toFixed(2)}%
                        </span>
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Alerts Quick Strip */}
        <div className="bg-white border border-violet-200/80 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Bell className="w-5 h-5 text-[#5B21B6] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Demonstration Price Alerts ({alerts.length})
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Track price thresholds for Indian (INR) and US (USD) companies in one view.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/alerts')}
            className="px-4 py-2 text-xs font-medium text-[#4C1D95] bg-[#F5F3FF] border border-violet-200 rounded-lg hover:bg-[#EDE9FE] whitespace-nowrap self-start sm:self-center"
          >
            Open Alerts
          </button>
        </div>
      </div>
    </div>
  );
}
