import { ApplettekLogo } from './ApplettekLogo';
import type { AppRoute } from '../types/veylora';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-white border-t border-slate-200">
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-2 space-y-4">
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                PulseStocks AI 360
              </span>
              <p className="mt-1.5 text-sm text-slate-600 max-w-md leading-relaxed">
                Cross-border financial intelligence, multi-currency planning, and
                regional market-hour tracking for customers in India and the United States.
              </p>
            </div>
            <ApplettekLogo size="md" showTagline />
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-slate-500">
              Platform
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="hover:text-slate-900 transition-colors"
                >
                  Overview
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/stocks')}
                  className="hover:text-slate-900 transition-colors"
                >
                  Stock Explorer
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/stock-dashboard')}
                  className="hover:text-slate-900 transition-colors"
                >
                  Stock Dashboard
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/watchlist')}
                  className="hover:text-slate-900 transition-colors"
                >
                  Watchlists
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/alerts')}
                  className="hover:text-slate-900 transition-colors"
                >
                  Price Alerts
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/pricing')}
                  className="hover:text-slate-900 transition-colors"
                >
                  India & US Pricing
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/security')}
                  className="hover:text-slate-900 transition-colors"
                >
                  Security Architecture
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/about')}
                  className="hover:text-slate-900 transition-colors"
                >
                  About APPLETTEK
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-slate-500">
              Account & Governance
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="hover:text-slate-900 transition-colors"
                >
                  Sign In
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/register')}
                  className="hover:text-slate-900 transition-colors"
                >
                  Create Account
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/terms')}
                  className="hover:text-slate-900 transition-colors"
                >
                  Terms of Service
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/privacy')}
                  className="hover:text-slate-900 transition-colors"
                >
                  Privacy Policy
                </button>
              </li>
            </ul>
          </div>
        </div>

        <p className="mt-10 text-xs text-slate-500 leading-relaxed max-w-4xl">
          <span className="font-semibold text-slate-600">Disclaimer: </span>
          PulseStocks AI 360 by APPLETTEK provides stock market monitoring, research and educational information
          only. It does not provide personalized investment advice or brokerage services. Market
          information may be delayed, illustrative or inaccurate. Investing involves risk, including
          loss of principal.
        </p>
        <p className="mt-3 text-xs text-slate-500">
          Contact:{' '}
          <a href="mailto:info@applettek.com" className="underline hover:text-slate-700">
            info@applettek.com
          </a>{' '}
          ·{' '}
          <a href="tel:+18477224913" className="underline hover:text-slate-700">
            +1 (847) 722-4913
          </a>
        </p>

        <div className="mt-6 pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} APPLETTEK. PulseStocks AI 360 is a product by APPLETTEK.
          </p>
          <p>
            Supported customer regions: India (INR · IST) & United States (USD · ET)
          </p>
        </div>
      </div>
    </footer>
  );
}
