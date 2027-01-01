import React, { useCallback, useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  CheckCircle2,
  CreditCard,
  LayoutDashboard,
  LogOut,
  MailCheck,
  RefreshCw,
  Shield,
  UserCog,
  Users,
} from 'lucide-react';
import { DeleteAccountPanel } from '../components/DeleteAccountPanel';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  formatCurrency,
  formatRegionalDateTime,
  getExchangeSessionState,
  REGION_CONFIGS,
  VEYLORA_PLANS,
} from '../lib/region';
import {
  BLUEPRINT_LIMITS,
  sanitizeText,
  validateDisplayName,
  validateTransferReference,
} from '../lib/validation';
import type {
  AppRoute,
  CountryCode,
  ManualPaymentRequest,
  MfaStatus,
  SecurityAuditLog,
  UserProfile,
  UserRole,
  ZellePaymentConfig,
} from '../types/veylora';

interface DashboardPageProps {
  onNavigate: (route: AppRoute) => void;
}

type DashboardTab = 'overview' | 'profile' | 'billing' | 'security' | 'admin';

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const {
    authReady,
    user,
    profile,
    profileLoading,
    serverVerification,
    resendVerificationEmail,
    refreshUserVerification,
    updateOwnPreferences,
    logout,
    writeAuditLog,
  } = useAuth();

  const [tab, setTab] = useState<DashboardTab>('overview');
  const [now, setNow] = useState(() => new Date());

  // Email verification state
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [verifyErr, setVerifyErr] = useState<string | null>(null);
  const [verifyBusy, setVerifyBusy] = useState(false);

  // Profile form state
  const [displayName, setDisplayName] = useState('');
  const [country, setCountry] = useState<CountryCode>('US');
  const [timezone, setTimezone] = useState('America/New_York');
  const [mfaStatus, setMfaStatus] = useState<MfaStatus>('RECOMMENDED');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Billing & Zelle state
  const [zelleConfig, setZelleConfig] = useState<ZellePaymentConfig | null>(null);
  const [ownRequests, setOwnRequests] = useState<ManualPaymentRequest[]>([]);
  const [planChoice, setPlanChoice] = useState<'PRO' | 'INSTITUTIONAL'>('PRO');
  const [transferRef, setTransferRef] = useState('');
  const [billingFeedback, setBillingFeedback] = useState<string | null>(null);
  const [billingError, setBillingError] = useState<string | null>(null);
  const [billingSubmitting, setBillingSubmitting] = useState(false);

  // Audit logs state
  const [auditLogs, setAuditLogs] = useState<SecurityAuditLog[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);

  // Admin / Support state
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [adminRequests, setAdminRequests] = useState<ManualPaymentRequest[]>([]);
  const [zelleAdminEnabled, setZelleAdminEnabled] = useState(false);
  const [zelleAdminBizName, setZelleAdminBizName] = useState('APPLETTEK LLC');
  const [zelleAdminHandle, setZelleAdminHandle] = useState('');
  const [zelleAdminNotice, setZelleAdminNotice] = useState(
    'Send exact USD plan amount via business Zelle and submit your bank confirmation reference. Subscriptions activate only after administrator verification.',
  );
  const [adminFeedback, setAdminFeedback] = useState<string | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);

  const isBootstrappedAdmin =
    Boolean(user?.emailVerified) && user?.email === 'bhargavib1910@gmail.com';
  const effectiveRole: UserRole = isBootstrappedAdmin
    ? 'ADMIN'
    : (profile?.role ?? 'USER');
  const isStaff = effectiveRole === 'ADMIN' || effectiveRole === 'SUPPORT';
  const isAdmin = effectiveRole === 'ADMIN';

  // Redirect unauthenticated users to login
  useEffect(() => {
    if (authReady && !user) {
      onNavigate('/login');
    }
  }, [authReady, user, onNavigate]);

  // Live clock tick
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Sync form inputs from loaded profile
  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setCountry(profile.country);
      setTimezone(profile.timezone);
      setMfaStatus(profile.mfaStatus);
    }
  }, [profile]);

  const loadBillingData = useCallback(async () => {
    if (!user || !user.emailVerified) return;
    try {
      // Load Zelle config only when enabled (or always if admin)
      try {
        const zSnap = await getDoc(doc(db, 'paymentsConfig', 'zelle'));
        if (zSnap.exists()) {
          const zData = zSnap.data() as ZellePaymentConfig;
          setZelleConfig(zData);
          if (isAdmin) {
            setZelleAdminEnabled(zData.enabled);
            setZelleAdminBizName(zData.businessDisplayName);
            setZelleAdminHandle(zData.zelleHandle);
            setZelleAdminNotice(zData.verificationNotice);
          }
        } else {
          setZelleConfig(null);
        }
      } catch {
        // Expected permission-denied for standard users when paymentsConfig/zelle is disabled or absent
        setZelleConfig(null);
      }

      const reqQuery = query(
        collection(db, 'manualPaymentRequests'),
        where('uid', '==', user.uid),
        limit(20),
      );
      const reqSnap = await getDocs(reqQuery);
      const rows: ManualPaymentRequest[] = reqSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ManualPaymentRequest, 'id'>),
      }));
      setOwnRequests(rows);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'manualPaymentRequests');
    }
  }, [user, isAdmin]);

  const loadAuditLogs = useCallback(async () => {
    if (!user || !user.emailVerified) return;
    setAuditLoading(true);
    try {
      const q = query(
        collection(db, 'auditLogs'),
        where('actorUid', '==', user.uid),
        limit(25),
      );
      const snap = await getDocs(q);
      const logs: SecurityAuditLog[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<SecurityAuditLog, 'id'>),
      }));
      logs.sort((a, b) => {
        const aSec = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
        const bSec = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
        return bSec - aSec;
      });
      setAuditLogs(logs);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'auditLogs');
    } finally {
      setAuditLoading(false);
    }
  }, [user]);

  const loadAdminConsole = useCallback(async () => {
    if (!user || !user.emailVerified || !isStaff) return;
    try {
      const usersSnap = await getDocs(query(collection(db, 'users'), limit(50)));
      setAdminUsers(usersSnap.docs.map((d) => d.data() as UserProfile));

      const reqSnap = await getDocs(
        query(collection(db, 'manualPaymentRequests'), limit(50)),
      );
      setAdminRequests(
        reqSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ManualPaymentRequest, 'id'>),
        })),
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'users | manualPaymentRequests');
    }
  }, [user, isStaff]);

  useEffect(() => {
    if (!user?.emailVerified) return;
    if (tab === 'billing') {
      void loadBillingData();
    } else if (tab === 'security') {
      void loadAuditLogs();
    } else if (tab === 'admin' && isStaff) {
      void loadBillingData();
      void loadAdminConsole();
    }
  }, [tab, user?.emailVerified, isStaff, loadBillingData, loadAuditLogs, loadAdminConsole]);

  if (!authReady || !user) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#F8FAFC]">
        <p className="text-sm text-slate-600">Checking authenticated session...</p>
      </div>
    );
  }

  // Email verification gate for newly registered Email/Password accounts
  if (!user.emailVerified) {
    const handleResend = async () => {
      setVerifyErr(null);
      setVerifyMsg(null);
      setVerifyBusy(true);
      try {
        await resendVerificationEmail();
        setVerifyMsg('Verification email sent. Check your inbox and spam folder.');
      } catch {
        setVerifyErr('Unable to send right now. Wait a minute before retrying.');
      } finally {
        setVerifyBusy(false);
      }
    };

    const handleRefresh = async () => {
      setVerifyErr(null);
      setVerifyMsg(null);
      setVerifyBusy(true);
      try {
        const verified = await refreshUserVerification();
        if (!verified) {
          setVerifyMsg('Email is still unverified. Click the link in your email first.');
        }
      } catch {
        setVerifyErr('Could not refresh verification status.');
      } finally {
        setVerifyBusy(false);
      }
    };

    return (
      <div className="min-h-[75vh] bg-[#F8FAFC] flex items-center justify-center px-6 py-12">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8 space-y-5">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#1E3A5F]">
            <MailCheck className="w-5 h-5" />
            <span>Email Verification Required</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Verify your email to activate your workspace
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            For account security, PulseStocks AI 360 requires a verified email address before
            storing profile records or opening protected workspace features. A
            verification link was sent to{' '}
            <strong className="text-slate-900">{user.email}</strong>.
          </p>

          {verifyMsg && (
            <div className="p-3 text-sm bg-slate-100 border border-slate-200 rounded-lg text-slate-800">
              {verifyMsg}
            </div>
          )}
          {verifyErr && (
            <div className="p-3 text-sm bg-red-50 border border-red-200 rounded-lg text-red-800">
              {verifyErr}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={verifyBusy}
              onClick={handleRefresh}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F] disabled:opacity-60 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>I Have Verified — Refresh</span>
            </button>
            <button
              type="button"
              disabled={verifyBusy}
              onClick={handleResend}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors"
            >
              Resend Email
            </button>
            <button
              type="button"
              onClick={() => void logout().then(() => onNavigate('/login'))}
              className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeCountry: CountryCode = profile?.country ?? 'US';
  const activeRegion = REGION_CONFIGS[activeCountry];
  const exchangeClock = getExchangeSessionState(now, activeCountry);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileFeedback(null);

    const err = validateDisplayName(displayName);
    if (err) {
      setProfileError(err);
      return;
    }

    setProfileSaving(true);
    try {
      await updateOwnPreferences({
        displayName,
        country,
        timezone: REGION_CONFIGS[country].timezone,
        mfaStatus,
      });
      setProfileFeedback('Regional and security preferences saved.');
    } catch {
      setProfileError('Unable to update preferences right now.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleSubmitZelleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBillingError(null);
    setBillingFeedback(null);

    const refErr = validateTransferReference(transferRef);
    if (refErr) {
      setBillingError(refErr);
      return;
    }

    const plan = VEYLORA_PLANS.find((p) => p.id === planChoice)!;
    setBillingSubmitting(true);
    try {
      const requestId = `req_${user.uid.slice(0, 8)}_${Date.now()}`;
      await setDoc(doc(db, 'manualPaymentRequests', requestId), {
        uid: user.uid,
        country: 'US',
        currency: 'USD',
        planId: planChoice,
        amountUsd: plan.usdMonthly,
        transferReference: transferRef.trim(),
        status: 'PENDING_ADMIN_VERIFICATION',
        reviewerNotes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog('ZELLE_MANUAL_REQUEST_SUBMITTED', `manualPaymentRequests/${requestId}`, 'PENDING');
      setTransferRef('');
      setBillingFeedback(
        'Verification request submitted. An administrator must verify receipt before activating the plan.',
      );
      await loadBillingData();
    } catch (error) {
      setBillingError('Manual payment requests require an admin-enabled business Zelle configuration.');
      handleFirestoreError(error, OperationType.CREATE, 'manualPaymentRequests');
    } finally {
      setBillingSubmitting(false);
    }
  };

  const handleSaveZelleConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setAdminError(null);
    setAdminFeedback(null);

    const cleanBiz = sanitizeText(zelleAdminBizName, BLUEPRINT_LIMITS.businessNameMax);
    const cleanHandle = sanitizeText(zelleAdminHandle, BLUEPRINT_LIMITS.zelleHandleMax);
    const cleanNotice = sanitizeText(zelleAdminNotice, BLUEPRINT_LIMITS.noticeMax);

    if (cleanBiz.length < 2 || cleanNotice.length < 10) {
      setAdminError('Provide a valid business name and verification notice.');
      return;
    }
    if (zelleAdminEnabled && cleanHandle.length < 3) {
      setAdminError('Enter the verified business Zelle identifier before enabling manual payments.');
      return;
    }

    try {
      await setDoc(doc(db, 'paymentsConfig', 'zelle'), {
        enabled: zelleAdminEnabled,
        businessDisplayName: cleanBiz,
        zelleHandle: cleanHandle,
        verificationNotice: cleanNotice,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog('ZELLE_CONFIG_UPDATED', 'paymentsConfig/zelle', 'SUCCESS');
      setAdminFeedback('Business Zelle configuration updated.');
      await loadBillingData();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'paymentsConfig/zelle');
    }
  };

  const handleReviewPaymentRequest = async (
    req: ManualPaymentRequest,
    decision: 'VERIFIED' | 'REJECTED',
  ) => {
    if (!isAdmin || !req.id) return;
    setAdminError(null);
    setAdminFeedback(null);
    try {
      await updateDoc(doc(db, 'manualPaymentRequests', req.id), {
        status: decision,
        reviewerNotes:
          decision === 'VERIFIED'
            ? 'Verified by administrator.'
            : 'Transfer reference could not be verified.',
        updatedAt: serverTimestamp(),
      });
      if (decision === 'VERIFIED') {
        await updateDoc(doc(db, 'users', req.uid), {
          subscriptionTier: req.planId,
          subscriptionStatus: 'ACTIVE',
          updatedAt: serverTimestamp(),
        });
      }
      await writeAuditLog(`MANUAL_PAYMENT_${decision}`, `manualPaymentRequests/${req.id}`, 'SUCCESS');
      setAdminFeedback(`Request ${req.id} marked ${decision}.`);
      await loadAdminConsole();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `manualPaymentRequests/${req.id}`);
    }
  };

  const handleRoleUpdate = async (targetUid: string, newRole: UserRole) => {
    if (!isAdmin) return;
    setAdminError(null);
    setAdminFeedback(null);
    try {
      await updateDoc(doc(db, 'users', targetUid), {
        role: newRole,
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog(`ROLE_UPDATED_${newRole}`, `users/${targetUid}`, 'SUCCESS');
      setAdminFeedback(`Updated role for ${targetUid} to ${newRole}.`);
      await loadAdminConsole();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
    }
  };

  const sidebarItems: { id: DashboardTab; label: string; icon: React.ReactNode; visible: boolean }[] = [
    { id: 'overview', label: 'Workspace Overview', icon: <LayoutDashboard className="w-4 h-4" />, visible: true },
    { id: 'profile', label: 'Profile & Region', icon: <UserCog className="w-4 h-4" />, visible: true },
    { id: 'billing', label: 'Billing & Zelle', icon: <CreditCard className="w-4 h-4" />, visible: true },
    { id: 'security', label: 'Security & Audit', icon: <Shield className="w-4 h-4" />, visible: true },
    { id: 'admin', label: 'Admin & Support', icon: <Users className="w-4 h-4" />, visible: isStaff },
  ];

  return (
    <div className="bg-[#F8FAFC] min-h-[calc(100vh-8rem)]">
      <div className="max-w-6xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar */}
        <aside className="lg:col-span-3 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div>
              <p className="text-xs text-slate-500">Signed in account</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900 truncate">
                {profile?.displayName || user.displayName || 'PulseStocks Member'}
              </p>
              <p className="text-xs text-slate-500 truncate">{user.email}</p>
            </div>
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
              <span>Role: <strong className="text-slate-900">{effectiveRole}</strong></span>
              <span>{activeCountry} · {activeRegion.currency}</span>
            </div>
          </div>

          <nav className="bg-white border border-slate-200 rounded-xl p-2 space-y-1" aria-label="Dashboard sections">
            {sidebarItems
              .filter((item) => item.visible)
              .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                    tab === item.id
                      ? 'bg-[#0F172A] text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}

            <div className="pt-2 mt-2 border-t border-slate-100 space-y-1">
              <p className="px-3.5 pt-1 text-xs font-medium text-slate-400">
                Stock Monitoring
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/stocks')}
                className="w-full text-left px-3.5 py-2 text-sm font-medium text-[#4C1D95] hover:bg-[#F5F3FF] rounded-lg transition-colors"
              >
                Stock Explorer
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/stock-dashboard')}
                className="w-full text-left px-3.5 py-2 text-sm font-medium text-[#4C1D95] hover:bg-[#F5F3FF] rounded-lg transition-colors"
              >
                Stock Dashboard
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/watchlist')}
                className="w-full text-left px-3.5 py-2 text-sm font-medium text-[#4C1D95] hover:bg-[#F5F3FF] rounded-lg transition-colors"
              >
                Watchlists
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/alerts')}
                className="w-full text-left px-3.5 py-2 text-sm font-medium text-[#4C1D95] hover:bg-[#F5F3FF] rounded-lg transition-colors"
              >
                Price Alerts
              </button>
            </div>

            <div className="pt-2 mt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => void logout().then(() => onNavigate('/login'))}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </nav>
        </aside>

        {/* Main Content Viewport */}
        <section className="lg:col-span-9 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <p className="text-xs text-slate-500">
                PulseStocks AI 360 / Protected Dashboard / {sidebarItems.find((i) => i.id === tab)?.label}
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                {sidebarItems.find((i) => i.id === tab)?.label}
              </h1>
            </div>
            <div className="text-xs text-slate-600 font-mono tabular-nums">
              {formatRegionalDateTime(now, activeCountry, profile?.timezone)}
            </div>
          </div>

          {profileLoading ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-600">
              Loading encrypted account profile...
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {tab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <p className="text-xs text-slate-500">Customer Jurisdiction</p>
                      <p className="mt-1.5 text-lg font-semibold text-slate-900">
                        {activeRegion.countryName} ({activeRegion.currency})
                      </p>
                      <p className="mt-1 text-xs text-slate-500">{activeRegion.timezoneLabel}</p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <p className="text-xs text-slate-500">Active Plan</p>
                      <p className="mt-1.5 text-lg font-semibold text-slate-900">
                        {profile?.subscriptionTier ?? 'FREE_PREVIEW'}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Status: {profile?.subscriptionStatus ?? 'ACTIVE_PREVIEW'}
                      </p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <p className="text-xs text-slate-500">Backend Token Verification</p>
                      <p className="mt-1.5 text-lg font-semibold text-slate-900">
                        {serverVerification?.serverVerified ? 'Verified JWT' : 'Checking'}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Provider: {serverVerification?.user.signInProvider ?? 'firebase'}
                      </p>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h2 className="text-base font-semibold text-slate-900">
                          {activeRegion.countryName} Exchange Schedule ({activeRegion.primaryExchanges})
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Regular session: {activeRegion.marketHoursLabel}
                        </p>
                      </div>
                      <span className="text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md px-3 py-1.5">
                        {exchangeClock.sessionStatusLabel}
                      </span>
                    </div>
                    <p className="text-2xl font-mono font-semibold text-slate-900 tabular-nums">
                      {exchangeClock.timeString}
                    </p>
                    <p className="text-xs text-slate-500">
                      Production live market-data feeds are not enabled in this MVP.
                    </p>
                  </div>
                </div>
              )}

              {/* PROFILE & REGION TAB */}
              {tab === 'profile' && (
                <div className="space-y-6">
                <form
                  onSubmit={handleProfileSave}
                  className="bg-white border border-slate-200 rounded-xl p-7 space-y-5 max-w-2xl"
                >
                  <h2 className="text-lg font-semibold text-slate-900">
                    Regional & Security Preferences
                  </h2>
                  {profileFeedback && (
                    <div className="p-3 text-sm bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900">
                      {profileFeedback}
                    </div>
                  )}
                  {profileError && (
                    <div className="p-3 text-sm bg-red-50 border border-red-200 rounded-lg text-red-800">
                      {profileError}
                    </div>
                  )}

                  <div>
                    <label htmlFor="prof-name" className="block text-sm font-medium text-slate-700">
                      Full name
                    </label>
                    <input
                      id="prof-name"
                      type="text"
                      maxLength={100}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="prof-country" className="block text-sm font-medium text-slate-700">
                        Country & Currency
                      </label>
                      <select
                        id="prof-country"
                        value={country}
                        onChange={(e) => {
                          const next = e.target.value as CountryCode;
                          setCountry(next);
                          setTimezone(REGION_CONFIGS[next].timezone);
                        }}
                        className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                      >
                        <option value="IN">India (INR ₹ · Asia/Kolkata)</option>
                        <option value="US">United States (USD $ · America/New_York)</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="prof-mfa" className="block text-sm font-medium text-slate-700">
                        Multi-Factor Authentication Posture
                      </label>
                      <select
                        id="prof-mfa"
                        value={mfaStatus}
                        onChange={(e) => setMfaStatus(e.target.value as MfaStatus)}
                        className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                      >
                        <option value="RECOMMENDED">Recommended (Email Verified)</option>
                        <option value="TOTP_PLANNED">TOTP Enrollment Planned</option>
                        <option value="ENROLLED">Hardware / TOTP Enforced</option>
                      </select>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500">
                    Note: Active TOTP/SMS second-factor enforcement requires Firebase Identity Platform MFA configuration in production.
                  </p>

                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="px-5 py-2.5 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F] disabled:opacity-60 transition-colors"
                  >
                    {profileSaving ? 'Saving...' : 'Save Preferences'}
                  </button>
                </form>
                <DeleteAccountPanel />
                </div>
              )}

              {/* BILLING & ZELLE TAB */}
              {tab === 'billing' && (
                <div className="space-y-6">
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 text-sm text-amber-950">
                    <p className="font-semibold">
                      Automated Payment Processing Disabled
                    </p>
                    <p className="mt-1 text-amber-900">
                      {activeRegion.recurringProviderName}. No card numbers or CVV values are ever collected by PulseStocks AI 360.
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <h2 className="text-lg font-semibold text-slate-900">
                      Regional Pricing ({activeRegion.currency})
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {VEYLORA_PLANS.map((plan) => {
                        const price =
                          activeCountry === 'IN' ? plan.inrMonthly : plan.usdMonthly;
                        const isCurrent = (profile?.subscriptionTier ?? 'FREE_PREVIEW') === plan.id;
                        return (
                          <div key={plan.id} className="border border-slate-200 rounded-lg p-4 space-y-2">
                            <p className="text-sm font-semibold text-slate-900">{plan.name}</p>
                            <p className="text-xl font-mono font-bold text-slate-900 tabular-nums">
                              {formatCurrency(price, activeCountry)}
                              <span className="text-xs font-sans font-normal text-slate-500"> / mo</span>
                            </p>
                            <p className="text-xs text-slate-500">
                              {isCurrent ? 'Current plan' : 'Subscribe from the Pricing page'}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {activeCountry === 'US' && (
                    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                      <h2 className="text-lg font-semibold text-slate-900">
                        US Manual Zelle Payment Instructions
                      </h2>
                      {!zelleConfig || !zelleConfig.enabled ? (
                        <p className="text-sm text-slate-600 leading-relaxed">
                          Manual Zelle payments are currently disabled by the administrator.
                          Zelle does not support automatic recurring subscriptions, and no
                          business payment identifier is displayed until explicitly approved
                          and enabled by an administrator.
                        </p>
                      ) : (
                        <div className="space-y-5">
                          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-sm space-y-1.5">
                            <p>
                              <span className="text-slate-500">Verified Business Name:</span>{' '}
                              <strong className="text-slate-900">{zelleConfig.businessDisplayName}</strong>
                            </p>
                            <p>
                              <span className="text-slate-500">Business Zelle Identifier:</span>{' '}
                              <strong className="font-mono text-slate-900">{zelleConfig.zelleHandle}</strong>
                            </p>
                            <p className="text-xs text-slate-600 pt-1">
                              {zelleConfig.verificationNotice}
                            </p>
                          </div>

                          {billingFeedback && (
                            <div className="p-3 text-sm bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900">
                              {billingFeedback}
                            </div>
                          )}
                          {billingError && (
                            <div className="p-3 text-sm bg-red-50 border border-red-200 rounded-lg text-red-800">
                              {billingError}
                            </div>
                          )}

                          <form onSubmit={handleSubmitZelleRequest} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                            <div>
                              <label htmlFor="zelle-plan" className="block text-xs font-medium text-slate-700">
                                Plan (USD)
                              </label>
                              <select
                                id="zelle-plan"
                                value={planChoice}
                                onChange={(e) => setPlanChoice(e.target.value as 'PRO' | 'INSTITUTIONAL')}
                                className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                              >
                                <option value="PRO">
                                  PulseStocks AI 360 Pro (${VEYLORA_PLANS.find((p) => p.id === 'PRO')?.usdMonthly} USD)
                                </option>
                                <option value="INSTITUTIONAL">
                                  PulseStocks AI 360 Teams (${VEYLORA_PLANS.find((p) => p.id === 'INSTITUTIONAL')?.usdMonthly} USD)
                                </option>
                              </select>
                            </div>
                            <div>
                              <label htmlFor="zelle-ref" className="block text-xs font-medium text-slate-700">
                                Bank / Zelle Reference ID
                              </label>
                              <input
                                id="zelle-ref"
                                type="text"
                                maxLength={64}
                                value={transferRef}
                                onChange={(e) => setTransferRef(e.target.value)}
                                placeholder="e.g. ZELLE-88412"
                                className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                              />
                            </div>
                            <button
                              type="submit"
                              disabled={billingSubmitting}
                              className="px-4 py-2 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F] disabled:opacity-60"
                            >
                              {billingSubmitting ? 'Submitting...' : 'Submit for Verification'}
                            </button>
                          </form>
                        </div>
                      )}

                      {ownRequests.length > 0 && (
                        <div className="pt-4 border-t border-slate-200">
                          <h3 className="text-sm font-semibold text-slate-900 mb-3">
                            Your Manual Verification Requests
                          </h3>
                          <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                            {ownRequests.map((r) => (
                              <div key={r.id} className="p-3.5 flex items-center justify-between text-sm">
                                <div>
                                  <span className="font-medium text-slate-900">{r.planId}</span>
                                  <span className="mx-2 text-slate-300">·</span>
                                  <span className="font-mono text-xs text-slate-600">{r.transferReference}</span>
                                </div>
                                <span className="text-xs font-medium text-slate-700">{r.status}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* SECURITY & AUDIT TAB */}
              {tab === 'security' && (
                <div className="space-y-6">
                  <div className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">Email Verification</p>
                      <p className="mt-1 font-medium text-slate-900 inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                        <span>Verified</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Assigned RBAC Role</p>
                      <p className="mt-1 font-medium text-slate-900">{effectiveRole}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Server Token Issued</p>
                      <p className="mt-1 font-mono text-xs text-slate-700 tabular-nums">
                        {serverVerification?.user.issuedAt
                          ? formatRegionalDateTime(
                              new Date(serverVerification.user.issuedAt * 1000),
                              activeCountry,
                            )
                          : 'Verified on server'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">MFA Posture</p>
                      <p className="mt-1 font-medium text-slate-900">
                        {profile?.mfaStatus ?? 'RECOMMENDED'}
                      </p>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                      <h2 className="text-base font-semibold text-slate-900">
                        Personal Security Audit Trail
                      </h2>
                      <button
                        type="button"
                        onClick={() => void loadAuditLogs()}
                        className="text-xs font-medium text-[#1E3A5F] hover:underline"
                      >
                        Refresh
                      </button>
                    </div>
                    {auditLoading ? (
                      <p className="p-6 text-sm text-slate-500">Loading audit events...</p>
                    ) : auditLogs.length === 0 ? (
                      <p className="p-6 text-sm text-slate-500">
                        No audit events recorded yet for this account.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-200">
                        {auditLogs.map((entry) => {
                          const ts = (entry.createdAt as { seconds?: number } | undefined)?.seconds;
                          return (
                            <div key={entry.id} className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div className="space-x-2">
                                <span className="font-mono font-semibold text-slate-900">{entry.action}</span>
                                <span className="text-slate-400">·</span>
                                <span className="text-slate-600">{entry.resource}</span>
                              </div>
                              <div className="space-x-3 text-slate-500 font-mono tabular-nums">
                                <span>{entry.outcome}</span>
                                <span>
                                  {ts ? formatRegionalDateTime(new Date(ts * 1000), activeCountry) : ''}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ADMIN & SUPPORT CONSOLE TAB */}
              {tab === 'admin' && isStaff && (
                <div className="space-y-6">
                  {adminFeedback && (
                    <div className="p-3.5 text-sm bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900">
                      {adminFeedback}
                    </div>
                  )}
                  {adminError && (
                    <div className="p-3.5 text-sm bg-red-50 border border-red-200 rounded-lg text-red-800">
                      {adminError}
                    </div>
                  )}

                  {isAdmin && (
                    <form
                      onSubmit={handleSaveZelleConfig}
                      className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                    >
                      <h2 className="text-base font-semibold text-slate-900">
                        US Business Zelle Configuration (Admin Only)
                      </h2>
                      <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={zelleAdminEnabled}
                          onChange={(e) => setZelleAdminEnabled(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-300"
                        />
                        <span>Enable manual US Zelle instructions for verified US users</span>
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-slate-700">
                            Business Display Name
                          </label>
                          <input
                            type="text"
                            value={zelleAdminBizName}
                            onChange={(e) => setZelleAdminBizName(e.target.value)}
                            className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700">
                            Verified Business Zelle Handle (Email/Tag)
                          </label>
                          <input
                            type="text"
                            value={zelleAdminHandle}
                            onChange={(e) => setZelleAdminHandle(e.target.value)}
                            placeholder="billing@business-domain.com"
                            className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700">
                          Verification Instructions
                        </label>
                        <textarea
                          rows={2}
                          value={zelleAdminNotice}
                          onChange={(e) => setZelleAdminNotice(e.target.value)}
                          className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-4 py-2 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F]"
                      >
                        Save Zelle Configuration
                      </button>
                    </form>
                  )}

                  {/* Manual Payment Queue */}
                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-200">
                      <h2 className="text-base font-semibold text-slate-900">
                        US Manual Payment Verification Queue
                      </h2>
                    </div>
                    {adminRequests.length === 0 ? (
                      <p className="p-6 text-sm text-slate-500">No manual payment requests submitted.</p>
                    ) : (
                      <div className="divide-y divide-slate-200">
                        {adminRequests.map((req) => (
                          <div key={req.id} className="p-4 flex flex-wrap items-center justify-between gap-4 text-sm">
                            <div>
                              <p className="font-medium text-slate-900">
                                {req.planId} · ${req.amountUsd} USD · Ref: {req.transferReference}
                              </p>
                              <p className="text-xs text-slate-500 font-mono">
                                User: {req.uid} · Status: {req.status}
                              </p>
                            </div>
                            {isAdmin && req.status === 'PENDING_ADMIN_VERIFICATION' && (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleReviewPaymentRequest(req, 'VERIFIED')}
                                  className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 rounded-md hover:bg-emerald-800"
                                >
                                  Verify & Activate
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleReviewPaymentRequest(req, 'REJECTED')}
                                  className="px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-md hover:bg-red-50"
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* RBAC Directory */}
                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-200">
                      <h2 className="text-base font-semibold text-slate-900">
                        User Accounts & RBAC Roles ({adminUsers.length})
                      </h2>
                    </div>
                    <div className="divide-y divide-slate-200">
                      {adminUsers.map((u) => (
                        <div key={u.uid} className="p-4 flex flex-wrap items-center justify-between gap-4 text-sm">
                          <div>
                            <p className="font-medium text-slate-900">{u.displayName}</p>
                            <p className="text-xs text-slate-500 font-mono">
                              {u.uid} · {u.country} ({u.currency}) · {u.subscriptionTier}
                            </p>
                          </div>
                          {isAdmin ? (
                            <select
                              aria-label={`Role for ${u.displayName}`}
                              value={u.role}
                              onChange={(e) => void handleRoleUpdate(u.uid, e.target.value as UserRole)}
                              className="px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                            >
                              <option value="USER">USER</option>
                              <option value="SUPPORT">SUPPORT</option>
                              <option value="ADMIN">ADMIN</option>
                            </select>
                          ) : (
                            <span className="text-xs font-medium text-slate-700">{u.role}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
