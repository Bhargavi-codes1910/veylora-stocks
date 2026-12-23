import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { TopBar } from './components/TopBar';
import { AuthProvider } from './context/AuthContext';
import { StockMonitorProvider } from './context/StockMonitorContext';
import { AboutPage } from './pages/AboutPage';
import { AlertsPage } from './pages/AlertsPage';
import {
  ForgotPasswordPage,
  LegalPage,
  LoginPage,
  RegisterPage,
} from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { LandingPage } from './pages/LandingPage';
import { AdminBillingPage } from './pages/AdminBillingPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { PaymentHistoryPage } from './pages/PaymentHistoryPage';
import { PaymentFailurePage, PaymentSuccessPage } from './pages/PaymentResultPages';
import { PricingPage } from './pages/PricingPage';
import { SubscriptionPage } from './pages/SubscriptionPage';
import { SecurityPage } from './pages/SecurityPage';
import { StockDashboardPage } from './pages/StockDashboardPage';
import { StockDetailsPage } from './pages/StockDetailsPage';
import { StockExplorerPage } from './pages/StockExplorerPage';
import { WatchlistPage } from './pages/WatchlistPage';
import type { AppRoute } from './types/veylora';

const STATIC_ROUTES: AppRoute[] = [
  '/',
  '/about',
  '/pricing',
  '/security',
  '/login',
  '/register',
  '/forgot-password',
  '/dashboard',
  '/stocks',
  '/stock-dashboard',
  '/watchlist',
  '/alerts',
  '/terms',
  '/privacy',
  '/subscription',
  '/payments',
  '/payment-success',
  '/payment-failure',
  '/admin/billing',
];

function parsePath(pathname: string): AppRoute {
  if (STATIC_ROUTES.includes(pathname as AppRoute)) {
    return pathname as AppRoute;
  }
  if (pathname.startsWith('/stocks/')) {
    const sym = pathname.slice('/stocks/'.length).trim();
    if (sym && /^[a-zA-Z0-9._\-]{1,20}$/.test(sym)) {
      return `/stocks/${sym.toUpperCase()}`;
    }
  }
  if (pathname.startsWith('/checkout/')) {
    const code = pathname.slice('/checkout/'.length).trim();
    if (/^[a-zA-Z]{2,24}$/.test(code)) {
      return `/checkout/${code.toUpperCase()}`;
    }
  }
  return '/';
}

function VeyloraRouter() {
  const [route, setRoute] = useState<AppRoute>(() =>
    parsePath(window.location.pathname),
  );

  useEffect(() => {
    const onPopState = () => {
      setRoute(parsePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute) => {
    if (window.location.pathname !== nextRoute) {
      window.history.pushState({}, '', nextRoute);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const stockDetailSymbol = route.startsWith('/stocks/')
    ? route.slice('/stocks/'.length)
    : null;

  const checkoutPlan = route.startsWith('/checkout/')
    ? route.slice('/checkout/'.length)
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <TopBar currentRoute={route} onNavigate={navigate} />
      <main className="flex-1">
        {route === '/' && <LandingPage onNavigate={navigate} />}
        {route === '/about' && <AboutPage onNavigate={navigate} />}
        {route === '/pricing' && <PricingPage onNavigate={navigate} />}
        {route === '/security' && <SecurityPage />}
        {route === '/login' && <LoginPage onNavigate={navigate} />}
        {route === '/register' && <RegisterPage onNavigate={navigate} />}
        {route === '/forgot-password' && <ForgotPasswordPage onNavigate={navigate} />}
        {route === '/dashboard' && <DashboardPage onNavigate={navigate} />}
        {route === '/stocks' && <StockExplorerPage onNavigate={navigate} />}
        {route === '/stock-dashboard' && <StockDashboardPage onNavigate={navigate} />}
        {route === '/watchlist' && <WatchlistPage onNavigate={navigate} />}
        {route === '/alerts' && <AlertsPage onNavigate={navigate} />}
        {stockDetailSymbol && (
          <StockDetailsPage symbol={stockDetailSymbol} onNavigate={navigate} />
        )}
        {route === '/subscription' && <SubscriptionPage onNavigate={navigate} />}
        {route === '/payments' && <PaymentHistoryPage onNavigate={navigate} />}
        {route === '/payment-success' && <PaymentSuccessPage onNavigate={navigate} />}
        {route === '/payment-failure' && <PaymentFailurePage onNavigate={navigate} />}
        {route === '/admin/billing' && <AdminBillingPage onNavigate={navigate} />}
        {checkoutPlan && <CheckoutPage planCode={checkoutPlan} onNavigate={navigate} />}
        {route === '/terms' && <LegalPage type="terms" onNavigate={navigate} />}
        {route === '/privacy' && <LegalPage type="privacy" onNavigate={navigate} />}
      </main>
      <Footer onNavigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <StockMonitorProvider>
          <VeyloraRouter />
        </StockMonitorProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
