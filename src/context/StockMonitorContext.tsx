import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { useAuth } from './AuthContext';
import { DEMO_STOCKS } from '../data/demoStocks';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { fetchMySubscription } from '../lib/billing';
import { sanitizeText } from '../lib/validation';

/** Thrown when the user's plan does not allow another alert. */
export class AlertLimitError extends Error {}
import type { DemoStock, PriceAlertRule, WatchlistEntry } from '../types/veylora';

interface StockMonitorContextValue {
  watchlist: WatchlistEntry[];
  alerts: PriceAlertRule[];
  syncing: boolean;
  isPersistedToAccount: boolean;
  isWatchlisted: (symbol: string) => boolean;
  addToWatchlist: (stock: DemoStock) => Promise<void>;
  removeFromWatchlist: (symbol: string) => Promise<void>;
  toggleWatchlist: (stock: DemoStock) => Promise<void>;
  loadStarterWatchlist: () => Promise<void>;
  createAlert: (params: {
    stock: DemoStock;
    condition: 'ABOVE' | 'BELOW';
    targetPrice: number;
    note?: string;
  }) => Promise<void>;
  toggleAlertActive: (alertId: string) => Promise<void>;
  deleteAlert: (alertId: string) => Promise<void>;
}

const StockMonitorContext = createContext<StockMonitorContextValue | null>(null);

export function StockMonitorProvider({ children }: { children: React.ReactNode }) {
  const { authReady, user, profile, writeAuditLog } = useAuth();
  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>([]);
  const [alerts, setAlerts] = useState<PriceAlertRule[]>([]);
  const [syncing, setSyncing] = useState(false);

  const canPersistToFirestore = Boolean(authReady && user && user.emailVerified && profile);

  const loadAccountMonitoringData = useCallback(async () => {
    if (!canPersistToFirestore || !user) return;
    setSyncing(true);
    try {
      const wlSnap = await getDocs(
        query(collection(db, 'users', user.uid, 'watchlist'), limit(50)),
      );
      const wlRows: WatchlistEntry[] = wlSnap.docs.map((d) => d.data() as WatchlistEntry);
      setWatchlist(wlRows);

      const alSnap = await getDocs(
        query(collection(db, 'users', user.uid, 'alerts'), limit(50)),
      );
      const alRows: PriceAlertRule[] = alSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PriceAlertRule, 'id'>),
      }));
      setAlerts(alRows);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `users/${user.uid}/watchlist|alerts`);
    } finally {
      setSyncing(false);
    }
  }, [canPersistToFirestore, user]);

  useEffect(() => {
    if (canPersistToFirestore) {
      void loadAccountMonitoringData();
    }
  }, [canPersistToFirestore, loadAccountMonitoringData]);

  const isWatchlisted = useCallback(
    (symbol: string) => watchlist.some((item) => item.symbol === symbol),
    [watchlist],
  );

  const addToWatchlist = useCallback(
    async (stock: DemoStock) => {
      if (watchlist.some((w) => w.symbol === stock.symbol)) return;
      const entry: WatchlistEntry = {
        uid: user?.uid,
        symbol: stock.symbol,
        market: stock.market,
        exchange: stock.exchange,
      };

      setWatchlist((prev) => [...prev, entry]);

      if (canPersistToFirestore && user) {
        const path = `users/${user.uid}/watchlist/${stock.symbol}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'watchlist', stock.symbol), {
            uid: user.uid,
            symbol: stock.symbol,
            market: stock.market,
            exchange: stock.exchange,
            addedAt: serverTimestamp(),
          });
          await writeAuditLog('WATCHLIST_ADDED', path, 'SUCCESS');
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      }
    },
    [watchlist, user, canPersistToFirestore, writeAuditLog],
  );

  const removeFromWatchlist = useCallback(
    async (symbol: string) => {
      setWatchlist((prev) => prev.filter((item) => item.symbol !== symbol));

      if (canPersistToFirestore && user) {
        const path = `users/${user.uid}/watchlist/${symbol}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'watchlist', symbol));
          await writeAuditLog('WATCHLIST_REMOVED', path, 'SUCCESS');
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      }
    },
    [user, canPersistToFirestore, writeAuditLog],
  );

  const toggleWatchlist = useCallback(
    async (stock: DemoStock) => {
      if (isWatchlisted(stock.symbol)) {
        await removeFromWatchlist(stock.symbol);
      } else {
        await addToWatchlist(stock);
      }
    },
    [isWatchlisted, removeFromWatchlist, addToWatchlist],
  );

  const loadStarterWatchlist = useCallback(async () => {
    const starterSymbols = ['RELIANCE', 'TCS', 'AAPL', 'NVDA'];
    for (const sym of starterSymbols) {
      const stock = DEMO_STOCKS.find((s) => s.symbol === sym);
      if (stock) {
        await addToWatchlist(stock);
      }
    }
  }, [addToWatchlist]);

  const createAlert = useCallback(
    async ({
      stock,
      condition,
      targetPrice,
      note = '',
    }: {
      stock: DemoStock;
      condition: 'ABOVE' | 'BELOW';
      targetPrice: number;
      note?: string;
    }) => {
      // Plan limit check. It fails open if the billing server cannot be reached quickly,
      // and it is enforced in the app only (alerts are stored in Firestore).
      if (user) {
        try {
          const sub = await fetchMySubscription(8000);
          if (alerts.length >= sub.maxAlerts) {
            throw new AlertLimitError(
              `Your ${sub.planName} plan allows up to ${sub.maxAlerts} alerts. Delete an alert or upgrade your plan to add more.`,
            );
          }
        } catch (error) {
          if (error instanceof AlertLimitError) {
            throw error;
          }
        }
      }
      const safeNote = sanitizeText(note, 160);
      const alertId = `alt_${stock.symbol.replace(/[^A-Z0-9]/g, '')}_${Date.now()}`;
      const newRule: PriceAlertRule = {
        id: alertId,
        uid: user?.uid,
        symbol: stock.symbol,
        condition,
        targetPrice,
        currency: stock.currency,
        active: true,
        note: safeNote,
      };

      setAlerts((prev) => [newRule, ...prev]);

      if (canPersistToFirestore && user) {
        const path = `users/${user.uid}/alerts/${alertId}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'alerts', alertId), {
            uid: user.uid,
            symbol: stock.symbol,
            condition,
            targetPrice,
            currency: stock.currency,
            active: true,
            note: safeNote,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await writeAuditLog('PRICE_ALERT_CREATED', path, 'SUCCESS');
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      }
    },
    [user, alerts, canPersistToFirestore, writeAuditLog],
  );

  const toggleAlertActive = useCallback(
    async (alertId: string) => {
      const existing = alerts.find((a) => a.id === alertId);
      if (!existing) return;
      const nextActive = !existing.active;

      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, active: nextActive } : a)),
      );

      if (canPersistToFirestore && user) {
        const path = `users/${user.uid}/alerts/${alertId}`;
        try {
          await updateDoc(doc(db, 'users', user.uid, 'alerts', alertId), {
            active: nextActive,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
    },
    [alerts, user, canPersistToFirestore],
  );

  const deleteAlert = useCallback(
    async (alertId: string) => {
      setAlerts((prev) => prev.filter((a) => a.id !== alertId));

      if (canPersistToFirestore && user) {
        const path = `users/${user.uid}/alerts/${alertId}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'alerts', alertId));
          await writeAuditLog('PRICE_ALERT_DELETED', path, 'SUCCESS');
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      }
    },
    [user, canPersistToFirestore, writeAuditLog],
  );

  return (
    <StockMonitorContext.Provider
      value={{
        watchlist,
        alerts,
        syncing,
        isPersistedToAccount: canPersistToFirestore,
        isWatchlisted,
        addToWatchlist,
        removeFromWatchlist,
        toggleWatchlist,
        loadStarterWatchlist,
        createAlert,
        toggleAlertActive,
        deleteAlert,
      }}
    >
      {children}
    </StockMonitorContext.Provider>
  );
}

export function useStockMonitor(): StockMonitorContextValue {
  const ctx = useContext(StockMonitorContext);
  if (!ctx) throw new Error('useStockMonitor must be used inside StockMonitorProvider');
  return ctx;
}
