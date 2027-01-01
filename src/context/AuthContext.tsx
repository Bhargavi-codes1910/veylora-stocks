import { SIGNUPS_ENABLED } from '../lib/featureFlags';
import React, { createContext, useCallback, useContext, useEffect, useState, useRef } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  deleteUser,
  getAdditionalUserInfo,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  addDoc,
} from 'firebase/firestore';
import {
  auth,
  configureAuthPersistence,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { REGION_CONFIGS } from '../lib/region';
import { BLUEPRINT_LIMITS, sanitizeText } from '../lib/validation';
import type {
  CountryCode,
  MfaStatus,
  ServerSessionVerification,
  UserProfile,
} from '../types/veylora';

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  profileLoading: boolean;
  selectedCountry: CountryCode;
  setSelectedCountry: (country: CountryCode) => void;
  serverVerification: ServerSessionVerification | null;
  registerWithEmail: (params: {
    fullName: string;
    email: string;
    password: string;
    country: CountryCode;
  }) => Promise<void>;
  loginWithEmail: (params: {
    email: string;
    password: string;
    rememberMe: boolean;
  }) => Promise<void>;
  loginWithGoogle: (preferredCountry?: CountryCode) => Promise<{ cancelled: boolean }>;
  requestPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshUserVerification: () => Promise<boolean>;
  updateOwnPreferences: (updates: {
    displayName: string;
    country: CountryCode;
    timezone: string;
    mfaStatus: MfaStatus;
  }) => Promise<void>;
  logout: () => Promise<void>;
  writeAuditLog: (action: string, resource: string, outcome: 'SUCCESS' | 'DENIED' | 'PENDING') => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function preflightAuthGuard(action: 'login' | 'register' | 'reset', country: CountryCode): Promise<void> {
  const response = await fetch('/api/security/auth-attempt-guard', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'VeyloraWeb',
    },
    body: JSON.stringify({ action, country }),
  });

    if (response.status === 429) {
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Request temporarily throttled. Please try again shortly.');
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [selectedCountry, setSelectedCountryState] = useState<CountryCode>('US');
  // Kept in a ref so changing the country in the UI does not re-run the auth listener,
  // which would reload the saved profile and reset the country back.
  const selectedCountryRef = useRef<CountryCode>(selectedCountry);
  useEffect(() => {
    selectedCountryRef.current = selectedCountry;
  }, [selectedCountry]);
  const [serverVerification, setServerVerification] = useState<ServerSessionVerification | null>(null);

  const writeAuditLog = useCallback(
    async (action: string, resource: string, outcome: 'SUCCESS' | 'DENIED' | 'PENDING') => {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.emailVerified) return;
      try {
        await addDoc(collection(db, 'auditLogs'), {
          actorUid: currentUser.uid,
          action: action.replace(/[^A-Z0-9_]/g, '_').slice(0, 64),
          resource: sanitizeText(resource, 128),
          country: selectedCountry,
          outcome,
          createdAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking audit log capture
      }
    },
    [selectedCountry],
  );

  const syncVerifiedUserProfile = useCallback(
    async (firebaseUser: User, fallbackCountry: CountryCode) => {
      if (!firebaseUser.emailVerified) {
        setProfile(null);
        return;
      }

      setProfileLoading(true);
      const userDocPath = `users/${firebaseUser.uid}`;
      const privateDocPath = `users/${firebaseUser.uid}/private/profile`;

      try {
        const userRef = doc(db, 'users', firebaseUser.uid);
        const snap = await getDoc(userRef);

        if (!snap.exists()) {
          const regionCfg = REGION_CONFIGS[fallbackCountry];
          const safeName = sanitizeText(
            firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'PulseStocks Member',
            BLUEPRINT_LIMITS.displayNameMax,
          );
          const normalizedName = safeName.length >= 2 ? safeName : 'PulseStocks Member';

          const newProfile: UserProfile = {
            uid: firebaseUser.uid,
            displayName: normalizedName,
            country: regionCfg.country,
            currency: regionCfg.currency,
            timezone: regionCfg.timezone,
            role: 'USER',
            subscriptionTier: 'FREE_PREVIEW',
            subscriptionStatus: 'ACTIVE_PREVIEW',
            mfaStatus: 'RECOMMENDED',
            acceptedTermsAt: serverTimestamp(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };

          await setDoc(userRef, newProfile);

          const providerIds = firebaseUser.providerData.map((p) => p.providerId);
          const authProvider: 'password' | 'google.com' | 'mixed' =
            providerIds.includes('google.com') && providerIds.includes('password')
              ? 'mixed'
              : providerIds.includes('google.com')
                ? 'google.com'
                : 'password';

          await setDoc(doc(db, 'users', firebaseUser.uid, 'private', 'profile'), {
            uid: firebaseUser.uid,
            email: firebaseUser.email || 'unknown@veylora.app',
            emailVerified: firebaseUser.emailVerified,
            authProvider,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          const createdSnap = await getDoc(userRef);
          if (createdSnap.exists()) {
            const created = createdSnap.data() as UserProfile;
            setProfile(created);
            setSelectedCountryState(created.country);
          }
        } else {
          const existing = snap.data() as UserProfile;
          setProfile(existing);
          setSelectedCountryState(existing.country);

          const privateRef = doc(db, 'users', firebaseUser.uid, 'private', 'profile');
          const privateSnap = await getDoc(privateRef);
          const providerIds = firebaseUser.providerData.map((p) => p.providerId);
          const authProvider: 'password' | 'google.com' | 'mixed' =
            providerIds.includes('google.com') && providerIds.includes('password')
              ? 'mixed'
              : providerIds.includes('google.com')
                ? 'google.com'
                : 'password';

          if (!privateSnap.exists()) {
            await setDoc(privateRef, {
              uid: firebaseUser.uid,
              email: firebaseUser.email || 'unknown@veylora.app',
              emailVerified: firebaseUser.emailVerified,
              authProvider,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(privateRef, {
              email: firebaseUser.email || 'unknown@veylora.app',
              emailVerified: firebaseUser.emailVerified,
              authProvider,
              updatedAt: serverTimestamp(),
            });
          }
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        if (msg.toLowerCase().includes('permission')) {
          handleFirestoreError(error, OperationType.WRITE, `${userDocPath} | ${privateDocPath}`);
        }
        throw error;
      } finally {
        setProfileLoading(false);
      }
    },
    [],
  );

  const verifySessionWithServer = useCallback(async (firebaseUser: User) => {
    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch('/api/security/session-verify', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const data = (await res.json()) as ServerSessionVerification;
        setServerVerification(data);
      } else {
        setServerVerification(null);
      }
    } catch {
      setServerVerification(null);
    }
  }, []);

  useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      try {
        if (firebaseUser) {
          await verifySessionWithServer(firebaseUser);
          if (firebaseUser.emailVerified) {
            await syncVerifiedUserProfile(firebaseUser, selectedCountryRef.current);
          } else {
            setProfile(null);
          }
        } else {
          setProfile(null);
          setServerVerification(null);
        }
      } catch {
        setProfile(null);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [syncVerifiedUserProfile, verifySessionWithServer]);

  const setSelectedCountry = useCallback((country: CountryCode) => {
    setSelectedCountryState(country);
  }, []);

  const registerWithEmail = useCallback(
    async ({
      fullName,
      email,
      password,
      country,
    }: {
      fullName: string;
      email: string;
      password: string;
      country: CountryCode;
    }) => {
      if (!SIGNUPS_ENABLED) {
        throw Object.assign(new Error('Registrations closed'), { code: 'auth/signups-closed' });
      }
      await preflightAuthGuard('register', country);
      setSelectedCountryState(country);
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const cleanedName = sanitizeText(fullName, BLUEPRINT_LIMITS.displayNameMax);
      await updateProfile(cred.user, { displayName: cleanedName });
      await sendEmailVerification(cred.user);
      setUser({ ...cred.user });
    },
    [],
  );

  const loginWithEmail = useCallback(
    async ({
      email,
      password,
      rememberMe,
    }: {
      email: string;
      password: string;
      rememberMe: boolean;
    }) => {
      await preflightAuthGuard('login', selectedCountry);
      await configureAuthPersistence(rememberMe);
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (cred.user.emailVerified) {
        await syncVerifiedUserProfile(cred.user, selectedCountry);
        await writeAuditLog('SIGN_IN_EMAIL', 'auth/session', 'SUCCESS');
      }
    },
    [selectedCountry, syncVerifiedUserProfile, writeAuditLog],
  );

  const loginWithGoogle = useCallback(
    async (preferredCountry?: CountryCode): Promise<{ cancelled: boolean }> => {
      const targetCountry = preferredCountry ?? selectedCountry;
      await preflightAuthGuard('login', targetCountry);
      try {
        const cred = await signInWithPopup(auth, googleProvider);
        if (!SIGNUPS_ENABLED && getAdditionalUserInfo(cred)?.isNewUser) {
          try {
            await deleteUser(cred.user);
          } catch {
            await signOut(auth);
          }
          throw Object.assign(new Error('Registrations closed'), { code: 'auth/signups-closed' });
        }
        if (preferredCountry) {
          setSelectedCountryState(preferredCountry);
        }
        await syncVerifiedUserProfile(cred.user, targetCountry);
        await verifySessionWithServer(cred.user);
        await writeAuditLog('SIGN_IN_GOOGLE', 'auth/session', 'SUCCESS');
        return { cancelled: false };
      } catch (error) {
        const code =
          typeof error === 'object' && error !== null && 'code' in error
            ? String((error as { code?: unknown }).code)
            : '';
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          return { cancelled: true };
        }
        throw error;
      }
    },
    [selectedCountry, syncVerifiedUserProfile, verifySessionWithServer, writeAuditLog],
  );

  const requestPasswordReset = useCallback(
    async (email: string) => {
      await preflightAuthGuard('reset', selectedCountry);
      try {
        await sendPasswordResetEmail(auth, email.trim());
      } catch (error) {
        const code =
          typeof error === 'object' && error !== null && 'code' in error
            ? String((error as { code?: unknown }).code)
            : '';
        // Never reveal whether an account exists for user-not-found
        if (code !== 'auth/user-not-found') {
          throw error;
        }
      }
    },
    [selectedCountry],
  );

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) throw new Error('No active user session.');
    await sendEmailVerification(auth.currentUser);
  }, []);

  const refreshUserVerification = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    const refreshed = auth.currentUser;
    setUser({ ...refreshed });
    await verifySessionWithServer(refreshed);
    if (refreshed.emailVerified) {
      await syncVerifiedUserProfile(refreshed, selectedCountry);
      await writeAuditLog('EMAIL_VERIFIED', `users/${refreshed.uid}`, 'SUCCESS');
      return true;
    }
    return false;
  }, [selectedCountry, syncVerifiedUserProfile, verifySessionWithServer, writeAuditLog]);

  const updateOwnPreferences = useCallback(
    async (updates: {
      displayName: string;
      country: CountryCode;
      timezone: string;
      mfaStatus: MfaStatus;
    }) => {
      if (!auth.currentUser || !auth.currentUser.emailVerified) {
        throw new Error('Verify your email before updating account settings.');
      }
      const userDocPath = `users/${auth.currentUser.uid}`;
      const regionCfg = REGION_CONFIGS[updates.country];
      const safeName = sanitizeText(updates.displayName, BLUEPRINT_LIMITS.displayNameMax);
      const safeTz = BLUEPRINT_LIMITS.timezoneRegex.test(updates.timezone)
        ? updates.timezone.slice(0, 64)
        : regionCfg.timezone;

      try {
        await updateDoc(doc(db, 'users', auth.currentUser.uid), {
          displayName: safeName,
          country: updates.country,
          currency: regionCfg.currency,
          timezone: safeTz,
          mfaStatus: updates.mfaStatus,
          updatedAt: serverTimestamp(),
        });
        await updateProfile(auth.currentUser, { displayName: safeName });
        const snap = await getDoc(doc(db, 'users', auth.currentUser.uid));
        if (snap.exists()) {
          const updated = snap.data() as UserProfile;
          setProfile(updated);
          setSelectedCountryState(updated.country);
        }
        await writeAuditLog('PROFILE_PREFERENCES_UPDATED', userDocPath, 'SUCCESS');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userDocPath);
      }
    },
    [writeAuditLog],
  );

  const logout = useCallback(async () => {
    await writeAuditLog('SIGN_OUT', 'auth/session', 'SUCCESS');
    await signOut(auth);
    setProfile(null);
    setServerVerification(null);
  }, [writeAuditLog]);

  return (
    <AuthContext.Provider
      value={{
        authReady,
        user,
        profile,
        profileLoading,
        selectedCountry,
        setSelectedCountry,
        serverVerification,
        registerWithEmail,
        loginWithEmail,
        loginWithGoogle,
        requestPasswordReset,
        resendVerificationEmail,
        refreshUserVerification,
        updateOwnPreferences,
        logout,
        writeAuditLog,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
