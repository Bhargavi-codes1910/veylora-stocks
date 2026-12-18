import type { DemoStock, StockPricePoint } from '../types/veylora';

function buildSeries(base: number, deltas: number[], labels: string[]): StockPricePoint[] {
  return labels.map((label, idx) => ({
    label,
    price: Number((base * (1 + (deltas[idx] ?? 0))).toFixed(2)),
  }));
}

const LABELS_1D = ['Open', '10:30', '11:30', '12:30', '14:00', '15:00', 'Demo Ref'];
const LABELS_1W = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const LABELS_1M = ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Demo Ref'];
const LABELS_3M = ['M-3', 'M-2', 'M-1', 'Curr'];

/**
 * Clearly labelled demonstration reference dataset for India (NSE/BSE) & USA (NASDAQ/NYSE).
 * These are static illustrative figures for interface demonstration, NOT live market quotes.
 */
export const DEMO_STOCKS: DemoStock[] = [
  // INDIA — NSE / BSE (INR)
  {
    symbol: 'RELIANCE',
    companyName: 'Reliance Industries',
    market: 'IN',
    exchange: 'NSE',
    secondaryExchange: 'BSE',
    currency: 'INR',
    demoPrice: 2894.5,
    dailyChangePct: 1.18,
    demoTimestampIso: '2026-12-11T10:00:00Z',
    sector: 'Energy, Retail & Digital Services',
    headquarters: 'Mumbai, Maharashtra, India',
    marketCapLabel: 'Large Cap · India Index Constituent',
    summary:
      'Diversified Indian conglomerate operating across refining, petrochemicals, telecom (Jio), and consumer retail.',
    series: {
      '1D': buildSeries(2894.5, [-0.012, -0.008, -0.004, 0.002, 0.006, 0.009, 0], LABELS_1D),
      '1W': buildSeries(2894.5, [-0.025, -0.018, -0.011, -0.005, 0], LABELS_1W),
      '1M': buildSeries(2894.5, [-0.048, -0.031, -0.015, -0.008, 0], LABELS_1M),
      '3M': buildSeries(2894.5, [-0.072, -0.041, -0.019, 0], LABELS_3M),
    },
  },
  {
    symbol: 'TCS',
    companyName: 'TCS',
    market: 'IN',
    exchange: 'NSE',
    secondaryExchange: 'BSE',
    currency: 'INR',
    demoPrice: 4182.25,
    dailyChangePct: 0.64,
    demoTimestampIso: '2026-12-11T10:00:00Z',
    sector: 'Information Technology & Consulting',
    headquarters: 'Mumbai, Maharashtra, India',
    marketCapLabel: 'Large Cap · India IT Services',
    summary:
      'Tata Consultancy Services provides enterprise IT consulting, cloud modernization, and managed digital engineering globally.',
    series: {
      '1D': buildSeries(4182.25, [-0.007, -0.003, 0.001, -0.002, 0.003, 0.005, 0], LABELS_1D),
      '1W': buildSeries(4182.25, [-0.019, -0.014, -0.009, -0.004, 0], LABELS_1W),
      '1M': buildSeries(4182.25, [-0.035, -0.022, -0.012, -0.005, 0], LABELS_1M),
      '3M': buildSeries(4182.25, [-0.054, -0.032, -0.014, 0], LABELS_3M),
    },
  },
  {
    symbol: 'INFY',
    companyName: 'Infosys',
    market: 'IN',
    exchange: 'NSE',
    secondaryExchange: 'BSE',
    currency: 'INR',
    demoPrice: 1864.8,
    dailyChangePct: -0.42,
    demoTimestampIso: '2026-12-11T10:00:00Z',
    sector: 'Information Technology & Digital Transformation',
    headquarters: 'Bengaluru, Karnataka, India',
    marketCapLabel: 'Large Cap · Dual-Listed India/ADR',
    summary:
      'Global technology services and digital consulting enterprise serving financial, retail, and manufacturing institutions.',
    series: {
      '1D': buildSeries(1864.8, [0.005, 0.003, 0.001, -0.001, -0.003, -0.005, 0], LABELS_1D),
      '1W': buildSeries(1864.8, [0.014, 0.009, 0.005, 0.003, 0], LABELS_1W),
      '1M': buildSeries(1864.8, [-0.021, -0.011, 0.008, 0.004, 0], LABELS_1M),
      '3M': buildSeries(1864.8, [-0.044, -0.018, 0.012, 0], LABELS_3M),
    },
  },
  {
    symbol: 'HDFCBANK',
    companyName: 'HDFC Bank',
    market: 'IN',
    exchange: 'BSE',
    secondaryExchange: 'NSE',
    currency: 'INR',
    demoPrice: 1742.6,
    dailyChangePct: 0.91,
    demoTimestampIso: '2026-12-11T10:00:00Z',
    sector: 'Private Sector Banking & Financial Services',
    headquarters: 'Mumbai, Maharashtra, India',
    marketCapLabel: 'Large Cap · Banking Benchmark',
    summary:
      'Leading Indian private sector bank offering retail banking, wholesale lending, treasury, and institutional custody.',
    series: {
      '1D': buildSeries(1742.6, [-0.009, -0.006, -0.002, 0.001, 0.004, 0.007, 0], LABELS_1D),
      '1W': buildSeries(1742.6, [-0.022, -0.015, -0.008, -0.003, 0], LABELS_1W),
      '1M': buildSeries(1742.6, [-0.04, -0.026, -0.012, -0.006, 0], LABELS_1M),
      '3M': buildSeries(1742.6, [-0.061, -0.033, -0.015, 0], LABELS_3M),
    },
  },
  {
    symbol: 'ICICIBANK',
    companyName: 'ICICI Bank',
    market: 'IN',
    exchange: 'BSE',
    secondaryExchange: 'NSE',
    currency: 'INR',
    demoPrice: 1296.4,
    dailyChangePct: 1.35,
    demoTimestampIso: '2026-12-11T10:00:00Z',
    sector: 'Banking & Institutional Finance',
    headquarters: 'Mumbai, Maharashtra, India',
    marketCapLabel: 'Large Cap · Private Banking',
    summary:
      'Indian multinational banking and financial services group providing corporate, SME, and digital retail banking.',
    series: {
      '1D': buildSeries(1296.4, [-0.013, -0.009, -0.004, 0.002, 0.007, 0.011, 0], LABELS_1D),
      '1W': buildSeries(1296.4, [-0.028, -0.019, -0.011, -0.006, 0], LABELS_1W),
      '1M': buildSeries(1296.4, [-0.052, -0.034, -0.019, -0.009, 0], LABELS_1M),
      '3M': buildSeries(1296.4, [-0.081, -0.049, -0.022, 0], LABELS_3M),
    },
  },
  {
    symbol: 'SBIN',
    companyName: 'State Bank of India',
    market: 'IN',
    exchange: 'BSE',
    secondaryExchange: 'NSE',
    currency: 'INR',
    demoPrice: 842.15,
    dailyChangePct: -0.28,
    demoTimestampIso: '2026-12-11T10:00:00Z',
    sector: 'Public Sector Banking',
    headquarters: 'Mumbai, Maharashtra, India',
    marketCapLabel: 'Large Cap · Public Sector Bank',
    summary:
      'India’s largest public sector banking and financial services institution with nationwide domestic and international operations.',
    series: {
      '1D': buildSeries(842.15, [0.004, 0.002, 0.001, -0.001, -0.002, -0.004, 0], LABELS_1D),
      '1W': buildSeries(842.15, [0.009, 0.006, 0.004, 0.002, 0], LABELS_1W),
      '1M': buildSeries(842.15, [-0.018, -0.009, 0.006, 0.002, 0], LABELS_1M),
      '3M': buildSeries(842.15, [-0.036, -0.015, 0.009, 0], LABELS_3M),
    },
  },

  // USA — NASDAQ / NYSE (USD)
  {
    symbol: 'AAPL',
    companyName: 'Apple',
    market: 'US',
    exchange: 'NASDAQ',
    currency: 'USD',
    demoPrice: 234.85,
    dailyChangePct: 0.78,
    demoTimestampIso: '2026-12-11T21:00:00Z',
    sector: 'Consumer Hardware & Ecosystem Services',
    headquarters: 'Cupertino, California, USA',
    marketCapLabel: 'Mega Cap · S&P 500 Constituent',
    summary:
      'Designs personal computing devices, mobile platforms, custom silicon, and recurring digital services worldwide.',
    series: {
      '1D': buildSeries(234.85, [-0.008, -0.005, -0.002, 0.001, 0.004, 0.006, 0], LABELS_1D),
      '1W': buildSeries(234.85, [-0.019, -0.012, -0.007, -0.003, 0], LABELS_1W),
      '1M': buildSeries(234.85, [-0.038, -0.025, -0.014, -0.005, 0], LABELS_1M),
      '3M': buildSeries(234.85, [-0.068, -0.041, -0.018, 0], LABELS_3M),
    },
  },
  {
    symbol: 'MSFT',
    companyName: 'Microsoft',
    market: 'US',
    exchange: 'NASDAQ',
    currency: 'USD',
    demoPrice: 428.4,
    dailyChangePct: 1.05,
    demoTimestampIso: '2026-12-11T21:00:00Z',
    sector: 'Enterprise Cloud & Productivity Software',
    headquarters: 'Redmond, Washington, USA',
    marketCapLabel: 'Mega Cap · Enterprise Software',
    summary:
      'Global cloud infrastructure (Azure), enterprise productivity suite, developer platforms, and security software provider.',
    series: {
      '1D': buildSeries(428.4, [-0.01, -0.006, -0.002, 0.002, 0.005, 0.008, 0], LABELS_1D),
      '1W': buildSeries(428.4, [-0.021, -0.014, -0.008, -0.004, 0], LABELS_1W),
      '1M': buildSeries(428.4, [-0.044, -0.029, -0.015, -0.006, 0], LABELS_1M),
      '3M': buildSeries(428.4, [-0.075, -0.046, -0.021, 0], LABELS_3M),
    },
  },
  {
    symbol: 'NVDA',
    companyName: 'NVIDIA',
    market: 'US',
    exchange: 'NASDAQ',
    currency: 'USD',
    demoPrice: 138.6,
    dailyChangePct: 2.14,
    demoTimestampIso: '2026-12-11T21:00:00Z',
    sector: 'Semiconductors & Accelerated Computing',
    headquarters: 'Santa Clara, California, USA',
    marketCapLabel: 'Mega Cap · Semiconductors',
    summary:
      'Develops data-center GPUs, high-speed networking interconnects, and accelerated computing software stacks.',
    series: {
      '1D': buildSeries(138.6, [-0.021, -0.014, -0.006, 0.004, 0.012, 0.018, 0], LABELS_1D),
      '1W': buildSeries(138.6, [-0.048, -0.032, -0.018, -0.009, 0], LABELS_1W),
      '1M': buildSeries(138.6, [-0.089, -0.056, -0.028, -0.012, 0], LABELS_1M),
      '3M': buildSeries(138.6, [-0.142, -0.088, -0.039, 0], LABELS_3M),
    },
  },
  {
    symbol: 'AMZN',
    companyName: 'Amazon',
    market: 'US',
    exchange: 'NASDAQ',
    currency: 'USD',
    demoPrice: 212.3,
    dailyChangePct: -0.51,
    demoTimestampIso: '2026-12-11T21:00:00Z',
    sector: 'Cloud Infrastructure & E-Commerce',
    headquarters: 'Seattle, Washington, USA',
    marketCapLabel: 'Mega Cap · Cloud & Commerce',
    summary:
      'Operates global digital commerce logistics and Amazon Web Services (AWS) cloud infrastructure.',
    series: {
      '1D': buildSeries(212.3, [0.006, 0.004, 0.001, -0.002, -0.004, -0.006, 0], LABELS_1D),
      '1W': buildSeries(212.3, [0.015, 0.009, 0.006, 0.003, 0], LABELS_1W),
      '1M': buildSeries(212.3, [-0.024, -0.012, 0.008, 0.003, 0], LABELS_1M),
      '3M': buildSeries(212.3, [-0.052, -0.022, 0.011, 0], LABELS_3M),
    },
  },
  {
    symbol: 'GOOGL',
    companyName: 'Alphabet',
    market: 'US',
    exchange: 'NASDAQ',
    currency: 'USD',
    demoPrice: 184.95,
    dailyChangePct: 0.44,
    demoTimestampIso: '2026-12-11T21:00:00Z',
    sector: 'Digital Platforms & Cloud Computing',
    headquarters: 'Mountain View, California, USA',
    marketCapLabel: 'Mega Cap · Class A Shares',
    summary:
      'Parent organization of Google Search, YouTube, Android, and Google Cloud enterprise infrastructure.',
    series: {
      '1D': buildSeries(184.95, [-0.004, -0.002, 0, 0.001, 0.002, 0.003, 0], LABELS_1D),
      '1W': buildSeries(184.95, [-0.012, -0.009, -0.005, -0.002, 0], LABELS_1W),
      '1M': buildSeries(184.95, [-0.028, -0.017, -0.009, -0.003, 0], LABELS_1M),
      '3M': buildSeries(184.95, [-0.049, -0.026, -0.011, 0], LABELS_3M),
    },
  },
  {
    symbol: 'TSLA',
    companyName: 'Tesla',
    market: 'US',
    exchange: 'NASDAQ',
    currency: 'USD',
    demoPrice: 346.2,
    dailyChangePct: -1.26,
    demoTimestampIso: '2026-12-11T21:00:00Z',
    sector: 'Electric Mobility & Energy Storage',
    headquarters: 'Austin, Texas, USA',
    marketCapLabel: 'Large Cap · Automotive & Energy',
    summary:
      'Designs and manufactures electric vehicles, grid-scale battery storage systems, and solar energy products.',
    series: {
      '1D': buildSeries(346.2, [0.014, 0.009, 0.004, -0.003, -0.008, -0.014, 0], LABELS_1D),
      '1W': buildSeries(346.2, [0.032, 0.021, 0.014, 0.008, 0], LABELS_1W),
      '1M': buildSeries(346.2, [-0.042, 0.019, 0.026, 0.011, 0], LABELS_1M),
      '3M': buildSeries(346.2, [-0.095, -0.034, 0.024, 0], LABELS_3M),
    },
  },
  {
    symbol: 'JPM',
    companyName: 'JPMorgan Chase',
    market: 'US',
    exchange: 'NYSE',
    currency: 'USD',
    demoPrice: 241.75,
    dailyChangePct: 0.56,
    demoTimestampIso: '2026-12-11T21:00:00Z',
    sector: 'Global Banking & Asset Management',
    headquarters: 'New York, New York, USA',
    marketCapLabel: 'Large Cap · NYSE Financial Benchmark',
    summary:
      'Leading global financial institution providing institutional banking, treasury services, and wealth management.',
    series: {
      '1D': buildSeries(241.75, [-0.005, -0.003, -0.001, 0.001, 0.003, 0.004, 0], LABELS_1D),
      '1W': buildSeries(241.75, [-0.014, -0.01, -0.006, -0.002, 0], LABELS_1W),
      '1M': buildSeries(241.75, [-0.031, -0.019, -0.01, -0.004, 0], LABELS_1M),
      '3M': buildSeries(241.75, [-0.058, -0.031, -0.013, 0], LABELS_3M),
    },
  },
  {
    symbol: 'V',
    companyName: 'Visa',
    market: 'US',
    exchange: 'NYSE',
    currency: 'USD',
    demoPrice: 312.4,
    dailyChangePct: 0.39,
    demoTimestampIso: '2026-12-11T21:00:00Z',
    sector: 'Global Payments Network',
    headquarters: 'San Francisco, California, USA',
    marketCapLabel: 'Large Cap · NYSE Payments Infrastructure',
    summary:
      'Operates global electronic payment clearing and settlement infrastructure across 200+ countries and territories.',
    series: {
      '1D': buildSeries(312.4, [-0.004, -0.002, 0, 0.001, 0.002, 0.003, 0], LABELS_1D),
      '1W': buildSeries(312.4, [-0.011, -0.007, -0.004, -0.002, 0], LABELS_1W),
      '1M': buildSeries(312.4, [-0.025, -0.015, -0.008, -0.003, 0], LABELS_1M),
      '3M': buildSeries(312.4, [-0.044, -0.024, -0.01, 0], LABELS_3M),
    },
  },
];

export function findDemoStock(symbol: string): DemoStock | undefined {
  const upper = symbol.trim().toUpperCase();
  return DEMO_STOCKS.find((s) => s.symbol === upper);
}

export function formatStockPrice(price: number, currency: 'INR' | 'USD'): string {
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(price);
}
