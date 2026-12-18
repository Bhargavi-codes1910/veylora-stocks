import { Bell, Bookmark, Compass, LayoutGrid } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStockMonitor } from '../context/StockMonitorContext';
import type { AppRoute } from '../types/veylora';

interface StockSubNavProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

export function StockSubNav({ currentRoute, onNavigate }: StockSubNavProps) {
  const { user } = useAuth();
  const { watchlist, alerts, isPersistedToAccount } = useStockMonitor();

  const links: { label: string; route: AppRoute; icon: React.ReactNode }[] = [
    {
      label: 'Stock Explorer',
      route: '/stocks',
      icon: <Compass className="w-4 h-4" />,
    },
    {
      label: 'Stock Dashboard',
      route: '/stock-dashboard',
      icon: <LayoutGrid className="w-4 h-4" />,
    },
    {
      label: `Watchlists (${watchlist.length})`,
      route: '/watchlist',
      icon: <Bookmark className="w-4 h-4" />,
    },
    {
      label: `Alerts (${alerts.length})`,
      route: '/alerts',
      icon: <Bell className="w-4 h-4" />,
    },
  ];

  const isDetailsRoute = currentRoute.startsWith('/stocks/');

  return (
    <div className="bg-white border-b border-violet-200/80">
      <div className="max-w-6xl mx-auto px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <nav className="flex flex-wrap items-center gap-1.5" aria-label="Stock monitoring navigation">
          {links.map((item) => {
            const active =
              currentRoute === item.route ||
              (item.route === '/stocks' && isDetailsRoute);
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => onNavigate(item.route)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#EDE9FE] text-[#4C1D95] border border-violet-300'
                    : 'text-slate-600 hover:text-[#4C1D95] hover:bg-[#F5F3FF] border border-transparent'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 text-xs">
          {user ? (
            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className="font-medium text-[#5B21B6] hover:underline whitespace-nowrap"
            >
              {isPersistedToAccount ? 'Account Synced · Open Profile' : 'Verify Email to Sync'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="font-medium text-[#5B21B6] hover:underline whitespace-nowrap"
            >
              Sign in to save watchlist & alerts
            </button>
          )}
        </div>
      </div>

      <div className="bg-[#F5F3FF] border-t border-violet-200/70">
        <div className="max-w-6xl mx-auto px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4C1D95]">
          <span>
            <strong>Demonstration Market Data:</strong> Prices and charts shown are illustrative sample figures for India (INR) and USA (USD), not live exchange feeds.
          </span>
        </div>
      </div>
    </div>
  );
}
