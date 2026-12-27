import { useState } from 'react';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  deleteUser,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
} from 'firebase/auth';
import { collection, deleteDoc, doc, getDocs } from 'firebase/firestore';
import { Loader2, Trash2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { errorMessage } from '../lib/billing';
import { auth, db } from '../lib/firebase';

/**
 * Self-service account deletion. Order matters: confirm identity, anonymize the backend record
 * (cancels any paid plan), delete the user's Firestore data, then delete the sign-in account.
 * Payment and invoice records are kept (anonymized) because they may be needed for tax and legal reasons.
 */
export function DeleteAccountPanel() {
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const current = auth.currentUser;
  const usesPassword = Boolean(current?.providerData.some((p) => p.providerId === 'password'));

  async function deleteAccount() {
    const user = auth.currentUser;
    if (!user) {
      return;
    }
    setError('');
    setBusy(true);
    try {
      if (usesPassword) {
        if (!user.email || !password) {
          throw new Error('Enter your password to confirm.');
        }
        await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
      } else {
        await reauthenticateWithPopup(user, new GoogleAuthProvider());
      }

      await apiFetch<void>('/api/v1/account', { method: 'DELETE' });

      for (const name of ['watchlist', 'alerts']) {
        const snap = await getDocs(collection(db, 'users', user.uid, name));
        await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
      }
      await deleteDoc(doc(db, 'users', user.uid, 'private', 'profile'));
      await deleteDoc(doc(db, 'users', user.uid));
      await deleteUser(user);
      window.location.assign('/');
    } catch (e: unknown) {
      const code =
        typeof e === 'object' && e !== null && 'code' in e ? String((e as { code?: unknown }).code) : '';
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        setError('That password is not correct.');
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Confirmation was cancelled. Your account has not been deleted.');
      } else if (code.startsWith('auth/')) {
        setError('Could not confirm your identity. Please sign in again and retry.');
      } else {
        setError(errorMessage(e));
      }
      setBusy(false);
    }
  }

  return (
    <div className="bg-white border border-red-200 rounded-xl p-7 space-y-4 max-w-2xl">
      <h2 className="text-lg font-semibold text-slate-900">Delete account</h2>
      <p className="text-sm text-slate-600 leading-relaxed">
        This permanently deletes your sign-in account, profile, watchlist and alerts, and cancels any paid plan.
        Payment records and invoices are kept in anonymized form because they may be required for tax and legal
        reasons, and security audit logs are retained. This cannot be undone.
      </p>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100"
        >
          <Trash2 className="w-4 h-4" /> Delete my account
        </button>
      ) : (
        <div className="space-y-3">
          <label className="block text-xs font-medium text-slate-700" htmlFor="delete-confirm">
            Type DELETE to confirm
          </label>
          <input
            id="delete-confirm"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            autoComplete="off"
          />
          {usesPassword && (
            <>
              <label className="block text-xs font-medium text-slate-700" htmlFor="delete-password">
                Your password
              </label>
              <input
                id="delete-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                autoComplete="current-password"
              />
            </>
          )}
          {!usesPassword && (
            <p className="text-xs text-slate-500">You will be asked to confirm with Google.</p>
          )}
          {error && <p className="text-sm text-red-900 bg-red-50 border border-red-200 rounded-lg p-3">{error}</p>}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy || confirmText !== 'DELETE'}
              onClick={() => void deleteAccount()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-700 rounded-lg hover:bg-red-800 disabled:opacity-50"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {busy ? 'Deleting…' : 'Permanently delete'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setOpen(false);
                setError('');
                setConfirmText('');
                setPassword('');
              }}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200/70"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
