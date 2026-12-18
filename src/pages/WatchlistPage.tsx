import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { StockSubNav } from '../components/StockSubNav';
import { useStockMonitor } from '../context/StockMonitorContext';
import { findDemoStock, formatStockPrice } from '../data/demoStocks';
import { formatRegionalDateTime } from '../lib/region';
import type { AppRoute, CountryCode, DemoStock } from '../types/veylora';

interface WatchlistPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function WatchlistPage({ onNavigate }: WatchlistPageProps) {
  const { watchlist, removeFromWatchlist, loadStarterWatchlist } = useStockMonitor();
  const [marketFilter, setMarketFilter] = useState<'ALL' | CountryCode>('ALL');

  const watchedStocks = useMemo(() => {
    return watchlist
      .map((entry) => findDemoStock(entry.symbol))
      .filter((s): s is DemoStock => Boolean(s))
      .filter((s) => (marketFilter === 'ALL' ? true : s.market === marketFilter));
  }, [watchlist, marketFilter]);

  const indiaCount = watchlist.filter((w) => w.market === 'IN').length;
  const usaCount = watchlist.filter((w) => w.market === 'US').length;

  return (
    <div className="bg-[#FAF9FF] min-h-[calc(100vh-8rem)]">
      <StockSubNav currentRoute="/watchlist" onNavigate={onNavigate} />

      <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#5B21B6]">
              Saved Equities · India & USA
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Watchlist
            </h1>
            <p className="text-sm text-slate-600">
              Monitor your saved stocks across NSE, BSE, NASDAQ, and NYSE.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-white border border-violet-200 rounded-lg self-start">
            {(['ALL', 'IN', 'US'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setMarketFilter(code)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  marketFilter === code
                    ? 'bg-[#5B21B6] text-white'
                    : 'text-slate-600 hover:text-[#4C1D95]'
                }`}
              >
                {code === 'ALL'
                  ? `All (${watchlist.length})`
                  : code === 'IN'
                    ? `India (${indiaCount})`
                    : `USA (${usaCount})`}
              </button>
            ))}
          </div>
        </div>

        {watchlist.length === 0 ? (
          <div className="bg-white border border-violet-200/80 rounded-xl p-10 text-center space-y-4">
            <Bookmark className="w-8 h-8 text-[#6D28D9] mx-auto" />
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-slate-900">
                Your watchlist is empty
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Add Indian or US stocks from the Stock Explorer, or load a starter
                set of demonstration companies to test alerts and monitoring.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/stocks')}
                className="px-4 py-2 text-sm font-medium text-white bg-[#5B21B6] rounded-lg hover:bg-[#4C1D95]"
              >
                Open Stock Explorer
              </button>
              <button
                type="button"
                onClick={() => void loadStarterWatchlist()}
                className="px-4 py-2 text-sm font-medium text-[#4C1D95] bg-[#F5F3FF] border border-violet-200 rounded-lg hover:bg-[#EDE9FE]"
              >
                Load Starter Watchlist
              </button>
            </div>
          </div>
        ) : watchedStocks.length === 0 ? (
          <div className="bg-white border border-violet-200/80 rounded-xl p-8 text-center text-sm text-slate-600">
            No saved stocks match the selected market filter.
          </div>
        ) : (
          <div className="bg-white border border-violet-200/80 rounded-xl divide-y divide-violet-100">
            {watchedStocks.map((stock) => {
              const isPositive = stock.dailyChangePct >= 0;
              return (
                <div
                  key={stock.symbol}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF9FF] transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-slate-900">{stock.companyName}</span>
                      <span className="font-mono text-xs font-semibold text-[#5B21B6]">
                        {stock.symbol}
                      </span>
                      <span className="text-xs text-slate-500">
                        {stock.exchange} · {stock.currency}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-mono tabular-nums">
                      Demo snapshot: {formatRegionalDateTime(new Date(stock.demoTimestampIso), stock.market)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                    <div className="text-left sm:text-right">
                      <p className="font-mono font-semibold text-slate-900 tabular-nums">
                        {formatStockPrice(stock.demoPrice, stock.currency)}
                      </p>
                      <p
                        className={`text-xs font-mono font-medium inline-flex items-center gap-1 tabular-nums ${
                          isPositive ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {isPositive ? (
                          <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {isPositive ? '+' : ''}
                          {stock.dailyChangePct.toFixed(2)}%
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/stocks/${stock.symbol}`)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#4C1D95] bg-[#F5F3FF] border border-violet-200 rounded-md hover:bg-[#EDE9FE]"
                      >
                        <span>Details</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${stock.symbol} from watchlist`}
                        onClick={() => void removeFromWatchlist(stock.symbol)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-rose-700 bg-white border border-rose-200 rounded-md hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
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
