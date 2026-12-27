import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BellPlus,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { StockSubNav } from '../components/StockSubNav';
import { AlertLimitError, useStockMonitor } from '../context/StockMonitorContext';
import { findDemoStock, formatStockPrice } from '../data/demoStocks';
import { formatRegionalDateTime, REGION_CONFIGS } from '../lib/region';
import type { AppRoute } from '../types/veylora';

interface StockDetailsPageProps {
  symbol: string;
  onNavigate: (route: AppRoute) => void;
}

type ChartRange = '1D' | '1W' | '1M' | '3M';

export function StockDetailsPage({ symbol, onNavigate }: StockDetailsPageProps) {
  const stock = findDemoStock(symbol);
  const { isWatchlisted, toggleWatchlist, createAlert } = useStockMonitor();

  const [range, setRange] = useState<ChartRange>('1M');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [showAlertForm, setShowAlertForm] = useState(false);
  const [alertCondition, setAlertCondition] = useState<'ABOVE' | 'BELOW'>('ABOVE');
  const [alertTarget, setAlertTarget] = useState(() =>
    stock ? String(Number((stock.demoPrice * 1.03).toFixed(2))) : '100',
  );
  const [alertNote, setAlertNote] = useState('');
  const [alertCreatedMsg, setAlertCreatedMsg] = useState<string | null>(null);
  const [alertError, setAlertError] = useState<string | null>(null);

  const chartGeometry = useMemo(() => {
    if (!stock) return null;
    const pts = stock.series[range];
    const width = 640;
    const height = 220;
    const padX = 24;
    const padY = 20;
    const prices = pts.map((p) => p.price);
    const minP = Math.min(...prices);
    const maxP = Math.max(...prices);
    const span = maxP - minP || 1;

    const coords = pts.map((p, idx) => {
      const x =
        pts.length === 1
          ? width / 2
          : padX + (idx / (pts.length - 1)) * (width - padX * 2);
      const y =
        height - padY - ((p.price - minP) / span) * (height - padY * 2);
      return { ...p, x, y };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
      .join(' ');
    const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height - padY} L ${coords[0].x} ${height - padY} Z`;

    return { coords, linePath, areaPath, width, height, minP, maxP };
  }, [stock, range]);

  if (!stock || !chartGeometry) {
    return (
      <div className="bg-[#FAF9FF] min-h-[calc(100vh-8rem)]">
        <StockSubNav currentRoute="/stocks" onNavigate={onNavigate} />
        <div className="max-w-4xl mx-auto px-6 py-16 text-center space-y-4">
          <h1 className="text-2xl font-bold text-slate-900">Stock not found</h1>
          <p className="text-sm text-slate-600">
            The ticker symbol {symbol} is not in the current demonstration catalog.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/stocks')}
            className="px-4 py-2 text-sm font-medium text-white bg-[#5B21B6] rounded-lg hover:bg-[#4C1D95]"
          >
            Back to Stock Explorer
          </button>
        </div>
      </div>
    );
  }

  const saved = isWatchlisted(stock.symbol);
  const isPositive = stock.dailyChangePct >= 0;
  const region = REGION_CONFIGS[stock.market];
  const activePoint =
    hoverIdx !== null ? chartGeometry.coords[hoverIdx] : chartGeometry.coords[chartGeometry.coords.length - 1];

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertError(null);
    setAlertCreatedMsg(null);
    const num = Number(alertTarget);
    if (!Number.isFinite(num) || num <= 0 || num > 10000000) {
      setAlertError('Enter a valid positive target price.');
      return;
    }

    try {
      await createAlert({
        stock,
        condition: alertCondition,
        targetPrice: Number(num.toFixed(2)),
        note: alertNote,
      });
      setAlertCreatedMsg(
        `Alert created for ${stock.symbol} ${alertCondition === 'ABOVE' ? 'above' : 'below'} ${formatStockPrice(num, stock.currency)}.`,
      );
      setAlertNote('');
      setShowAlertForm(false);
    } catch (error) {
      setAlertError(
        error instanceof AlertLimitError
          ? error.message
          : 'Could not save the alert. Please try again.',
      );
    }
  };

  return (
    <div className="bg-[#FAF9FF] min-h-[calc(100vh-8rem)]">
      <StockSubNav currentRoute={`/stocks/${stock.symbol}`} onNavigate={onNavigate} />

      <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">
        <div>
          <button
            type="button"
            onClick={() => onNavigate('/stocks')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B21B6] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Stock Explorer</span>
          </button>
        </div>

        {/* Header Summary Card */}
        <div className="bg-white border border-violet-200/80 rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
              <span className="font-mono font-semibold text-[#5B21B6]">{stock.symbol}</span>
              <span aria-hidden="true">·</span>
              <span>{stock.exchange}</span>
              {stock.secondaryExchange && (
                <>
                  <span aria-hidden="true">/</span>
                  <span>{stock.secondaryExchange}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{region.countryName} ({stock.currency})</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              {stock.companyName}
            </h1>
            <div className="flex flex-wrap items-baseline gap-4 pt-1">
              <span className="text-3xl font-mono font-bold text-slate-900 tabular-nums">
                {formatStockPrice(stock.demoPrice, stock.currency)}
              </span>
              <span
                className={`inline-flex items-center gap-1 text-sm font-mono font-semibold tabular-nums ${
                  isPositive ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {isPositive ? (
                  <TrendingUp className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <TrendingDown className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {isPositive ? '+' : ''}
                  {stock.dailyChangePct.toFixed(2)}% (Demo)
                </span>
              </span>
            </div>
            <p className="text-xs text-slate-500 font-mono tabular-nums">
              Demonstration snapshot: {formatRegionalDateTime(new Date(stock.demoTimestampIso), stock.market)} ({region.timezoneLabel})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => void toggleWatchlist(stock)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border transition-colors ${
                saved
                  ? 'bg-[#EDE9FE] text-[#4C1D95] border-violet-300'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-violet-300'
              }`}
            >
              {saved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
              <span>{saved ? 'Saved in Watchlist' : 'Add to Watchlist'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAlertForm((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#5B21B6] rounded-lg hover:bg-[#4C1D95] transition-colors"
            >
              <BellPlus className="w-4 h-4" />
              <span>Create Alert</span>
            </button>
          </div>
        </div>

        {alertCreatedMsg && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-emerald-900">
            <div className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <span>{alertCreatedMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/alerts')}
              className="text-xs font-semibold text-emerald-900 underline"
            >
              View All Alerts
            </button>
          </div>
        )}

        {/* Create Alert Form */}
        {showAlertForm && (
          <form
            onSubmit={handleCreateAlert}
            className="bg-white border border-violet-300 rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Create Demonstration Price Alert for {stock.symbol}
              </h2>
              <button
                type="button"
                onClick={() => setShowAlertForm(false)}
                className="text-xs text-slate-500 hover:text-slate-900"
              >
                Cancel
              </button>
            </div>
            {alertError && (
              <div className="p-3 text-sm bg-red-50 border border-red-200 rounded-lg text-red-800">
                {alertError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Condition
                </label>
                <select
                  value={alertCondition}
                  onChange={(e) => setAlertCondition(e.target.value as 'ABOVE' | 'BELOW')}
                  className="mt-1 w-full px-3 py-2 text-sm border border-violet-200 rounded-lg bg-white"
                >
                  <option value="ABOVE">Price rises above</option>
                  <option value="BELOW">Price drops below</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Target Price ({stock.currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={alertTarget}
                  onChange={(e) => setAlertTarget(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-sm border border-violet-200 rounded-lg font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Note (Optional)
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={alertNote}
                  onChange={(e) => setAlertNote(e.target.value)}
                  placeholder="e.g. Earnings watch level"
                  className="mt-1 w-full px-3 py-2 text-sm border border-violet-200 rounded-lg"
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-4 pt-1">
              <p className="text-xs text-slate-500">
                Alert rules are stored for demonstration monitoring only until live market feeds are enabled.
              </p>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-[#5B21B6] rounded-lg hover:bg-[#4C1D95]"
              >
                Save Alert Rule
              </button>
            </div>
          </form>
        )}

        {/* Chart & Company Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Interactive Price Chart */}
          <div className="lg:col-span-8 bg-white border border-violet-200/80 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Demonstration Price Chart
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                  {activePoint.label}:{' '}
                  <strong className="text-[#4C1D95]">
                    {formatStockPrice(activePoint.price, stock.currency)}
                  </strong>
                </p>
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-[#F5F3FF] border border-violet-200 rounded-lg">
                {(['1D', '1W', '1M', '3M'] as ChartRange[]).map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => {
                      setRange(tf);
                      setHoverIdx(null);
                    }}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                      range === tf
                        ? 'bg-[#5B21B6] text-white'
                        : 'text-slate-600 hover:text-[#4C1D95]'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>

            <div className="w-full overflow-hidden">
              <svg
                viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
                className="w-full h-56 select-none"
                role="img"
                aria-label={`${stock.companyName} demonstration price chart for ${range}`}
              >
                <defs>
                  <linearGradient id="veyloraLavenderFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {[0.25, 0.5, 0.75].map((ratio) => {
                  const y = 20 + ratio * (chartGeometry.height - 40);
                  return (
                    <line
                      key={ratio}
                      x1={24}
                      y1={y}
                      x2={chartGeometry.width - 24}
                      y2={y}
                      stroke="#EDE9FE"
                      strokeWidth="1"
                    />
                  );
                })}

                <path d={chartGeometry.areaPath} fill="url(#veyloraLavenderFill)" />
                <path
                  d={chartGeometry.linePath}
                  fill="none"
                  stroke="#5B21B6"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {chartGeometry.coords.map((pt, idx) => {
                  const isActive =
                    hoverIdx === idx ||
                    (hoverIdx === null && idx === chartGeometry.coords.length - 1);
                  return (
                    <g key={pt.label}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isActive ? 5 : 3.5}
                        fill={isActive ? '#4C1D95' : '#FFFFFF'}
                        stroke="#5B21B6"
                        strokeWidth="2"
                      />
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={16}
                        fill="transparent"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoverIdx(idx)}
                        onClick={() => setHoverIdx(idx)}
                      />
                      <text
                        x={pt.x}
                        y={chartGeometry.height - 4}
                        textAnchor="middle"
                        className="fill-slate-500 text-[10px] font-mono"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-2 border-t border-violet-100 font-mono tabular-nums">
              <span>Range Low: {formatStockPrice(chartGeometry.minP, stock.currency)}</span>
              <span>Range High: {formatStockPrice(chartGeometry.maxP, stock.currency)}</span>
            </div>
          </div>

          {/* Company & Exchange Metadata */}
          <div className="lg:col-span-4 bg-white border border-violet-200/80 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Company Information
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {stock.summary}
              </p>
            </div>

            <dl className="space-y-3 pt-4 border-t border-violet-100 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500">Primary Exchange</dt>
                <dd className="font-semibold text-slate-900">{stock.exchange}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500">Currency</dt>
                <dd className="font-mono font-semibold text-slate-900">{stock.currency}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500">Market Schedule</dt>
                <dd className="text-slate-800 font-mono text-xs">{region.marketHoursLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500">Headquarters</dt>
                <dd className="text-slate-800 text-right">{stock.headquarters}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500">Classification</dt>
                <dd className="text-slate-800 text-right">{stock.marketCapLabel}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
