import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Search,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { StockSubNav } from '../components/StockSubNav';
import { useStockMonitor } from '../context/StockMonitorContext';
import { DEMO_STOCKS, formatStockPrice } from '../data/demoStocks';
import { formatRegionalDateTime } from '../lib/region';
import type { AppRoute, CountryCode, ExchangeCode } from '../types/veylora';

interface StockExplorerPageProps {
  onNavigate: (route: AppRoute) => void;
}

type MarketTab = 'ALL' | CountryCode;
type ExchangeFilter = 'ALL' | ExchangeCode;

export function StockExplorerPage({ onNavigate }: StockExplorerPageProps) {
  const { isWatchlisted, toggleWatchlist } = useStockMonitor();
  const [marketTab, setMarketTab] = useState<MarketTab>('ALL');
  const [exchangeFilter, setExchangeFilter] = useState<ExchangeFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const marketTabs: { id: MarketTab; label: string }[] = [
    { id: 'ALL', label: 'All Markets' },
    { id: 'IN', label: 'India' },
    { id: 'US', label: 'USA' },
  ];

  const exchangeOptions: { id: ExchangeFilter; label: string; market?: CountryCode }[] = [
    { id: 'ALL', label: 'All Exchanges' },
    { id: 'NSE', label: 'NSE', market: 'IN' },
    { id: 'BSE', label: 'BSE', market: 'IN' },
    { id: 'NASDAQ', label: 'NASDAQ', market: 'US' },
    { id: 'NYSE', label: 'NYSE', market: 'US' },
  ];

  const handleMarketChange = (nextMarket: MarketTab) => {
    setMarketTab(nextMarket);
    if (nextMarket === 'IN' && (exchangeFilter === 'NASDAQ' || exchangeFilter === 'NYSE')) {
      setExchangeFilter('ALL');
    } else if (nextMarket === 'US' && (exchangeFilter === 'NSE' || exchangeFilter === 'BSE')) {
      setExchangeFilter('ALL');
    }
  };

  const filteredStocks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DEMO_STOCKS.filter((stock) => {
      if (marketTab !== 'ALL' && stock.market !== marketTab) {
        return false;
      }
      if (exchangeFilter !== 'ALL' && stock.exchange !== exchangeFilter) {
        return false;
      }
      if (q) {
        const matchesName = stock.companyName.toLowerCase().includes(q);
        const matchesSymbol = stock.symbol.toLowerCase().includes(q);
        return matchesName || matchesSymbol;
      }
      return true;
    });
  }, [marketTab, exchangeFilter, searchQuery]);

  return (
    <div className="bg-[#FAF9FF] min-h-[calc(100vh-8rem)]">
      <StockSubNav currentRoute="/stocks" onNavigate={onNavigate} />

      <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="text-xs font-medium text-[#5B21B6]">
              PulseStocks AI 360 Equity Monitoring · India & USA
            </span>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Stock Explorer
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl">
              Search demonstration equities across NSE, BSE, NASDAQ, and NYSE. Click any
              stock to view its demonstration chart or add it to your watchlist.
            </p>
          </div>
          <div className="text-xs text-slate-500 font-mono tabular-nums">
            Showing {filteredStocks.length} of {DEMO_STOCKS.length} demonstration listings
          </div>
        </div>

        {/* Market Tabs, Exchange Filters & Search Toolbar */}
        <div className="bg-white border border-violet-200/80 rounded-xl p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Market Tabs */}
            <div
              className="inline-flex items-center gap-1 p-1 bg-[#F5F3FF] border border-violet-200 rounded-lg self-start"
              role="tablist"
              aria-label="Market regions"
            >
              {marketTabs.map((tab) => {
                const active = marketTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleMarketChange(tab.id)}
                    className={`px-4 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#5B21B6] text-white shadow-sm'
                        : 'text-slate-700 hover:text-[#4C1D95]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Search Input */}
            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Search by company name or ticker symbol"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search company or ticker (e.g. TCS, AAPL)..."
                className="w-full pl-10 pr-9 py-2 text-sm bg-white border border-violet-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6D28D9] focus:border-transparent"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Exchange Filters */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-violet-100">
            <span className="text-xs font-medium text-slate-500 mr-1">Exchange:</span>
            {exchangeOptions.map((opt) => {
              const active = exchangeFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setExchangeFilter(opt.id);
                    if (opt.market && marketTab !== 'ALL' && marketTab !== opt.market) {
                      setMarketTab(opt.market);
                    }
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#EDE9FE] text-[#4C1D95] border-violet-300'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-violet-300 hover:text-[#4C1D95]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Searchable Stock Table */}
        {filteredStocks.length === 0 ? (
          <div className="bg-white border border-violet-200/80 rounded-xl p-10 text-center space-y-3">
            <p className="text-base font-semibold text-slate-900">
              No matching demonstration equities found
            </p>
            <p className="text-sm text-slate-600">
              Try clearing your search query or selecting All Markets and All Exchanges.
            </p>
            <button
              type="button"
              onClick={() => {
                setMarketTab('ALL');
                setExchangeFilter('ALL');
                setSearchQuery('');
              }}
              className="px-4 py-2 text-sm font-medium text-white bg-[#5B21B6] rounded-lg hover:bg-[#4C1D95] transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="bg-white border border-violet-200/80 rounded-xl overflow-hidden">
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F5F3FF] border-b border-violet-200/80 text-xs font-semibold text-[#4C1D95]">
                    <th className="py-3.5 px-5">Company</th>
                    <th className="py-3.5 px-4">Symbol</th>
                    <th className="py-3.5 px-4">Exchange</th>
                    <th className="py-3.5 px-4 text-right">Demo Price</th>
                    <th className="py-3.5 px-4">Currency</th>
                    <th className="py-3.5 px-4 text-right">Daily Change</th>
                    <th className="py-3.5 px-4">Demo Timestamp</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-violet-100 text-sm">
                  {filteredStocks.map((stock) => {
                    const saved = isWatchlisted(stock.symbol);
                    const isPositive = stock.dailyChangePct >= 0;
                    const formattedTime = formatRegionalDateTime(
                      new Date(stock.demoTimestampIso),
                      stock.market,
                    );
                    return (
                      <tr
                        key={stock.symbol}
                        className="hover:bg-[#FAF9FF] transition-colors"
                      >
                        <td className="py-3.5 px-5">
                          <div className="font-semibold text-slate-900">
                            {stock.companyName}
                          </div>
                          <div className="text-xs text-slate-500">{stock.sector}</div>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-semibold text-[#4C1D95]">
                          {stock.symbol}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700 font-medium">
                          {stock.exchange}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          {formatStockPrice(stock.demoPrice, stock.currency)}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                          {stock.currency}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                          <span
                            className={`inline-flex items-center justify-end gap-1 font-medium ${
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
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500 font-mono tabular-nums">
                          {formattedTime}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onNavigate(`/stocks/${stock.symbol}`)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#4C1D95] bg-[#F5F3FF] border border-violet-200 rounded-md hover:bg-[#EDE9FE] transition-colors whitespace-nowrap"
                            >
                              <span>View Details</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void toggleWatchlist(stock)}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                                saved
                                  ? 'bg-[#5B21B6] text-white border-[#5B21B6] hover:bg-[#4C1D95]'
                                  : 'bg-white text-slate-700 border-slate-200 hover:border-violet-300 hover:text-[#4C1D95]'
                              }`}
                            >
                              {saved ? (
                                <>
                                  <BookmarkCheck className="w-3.5 h-3.5" />
                                  <span>Saved</span>
                                </>
                              ) : (
                                <>
                                  <Bookmark className="w-3.5 h-3.5" />
                                  <span>Add to Watchlist</span>
                                </>
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Stack */}
            <div className="md:hidden divide-y divide-violet-100">
              {filteredStocks.map((stock) => {
                const saved = isWatchlisted(stock.symbol);
                const isPositive = stock.dailyChangePct >= 0;
                return (
                  <div key={stock.symbol} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-900">{stock.companyName}</p>
                        <p className="text-xs text-slate-500">
                          <span className="font-mono font-semibold text-[#4C1D95]">{stock.symbol}</span>
                          {' · '}
                          {stock.exchange}
                          {' · '}
                          {stock.currency}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono font-semibold text-slate-900 tabular-nums">
                          {formatStockPrice(stock.demoPrice, stock.currency)}
                        </p>
                        <p
                          className={`text-xs font-mono font-medium tabular-nums ${
                            isPositive ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {isPositive ? '+' : ''}
                          {stock.dailyChangePct.toFixed(2)}%
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 font-mono tabular-nums">
                      Demo snapshot: {formatRegionalDateTime(new Date(stock.demoTimestampIso), stock.market)}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/stocks/${stock.symbol}`)}
                        className="flex-1 py-2 px-3 text-xs font-medium text-[#4C1D95] bg-[#F5F3FF] border border-violet-200 rounded-md"
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleWatchlist(stock)}
                        className={`flex-1 py-2 px-3 text-xs font-medium rounded-md border ${
                          saved
                            ? 'bg-[#5B21B6] text-white border-[#5B21B6]'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {saved ? 'Saved in Watchlist' : 'Add to Watchlist'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
