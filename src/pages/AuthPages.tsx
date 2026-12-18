import React, { useState } from 'react';
import { Eye, EyeOff, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { ApplettekLogo } from '../components/ApplettekLogo';
import { useAuth } from '../context/AuthContext';
import {
  mapAuthErrorMessage,
  validateDisplayName,
  validateEmail,
  validatePasswordStrength,
} from '../lib/validation';
import type { AppRoute, CountryCode } from '../types/veylora';

interface AuthPageProps {
  onNavigate: (route: AppRoute) => void;
}

function GoogleIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function LoginPage({ onNavigate }: AuthPageProps) {
  const { loginWithEmail, loginWithGoogle, selectedCountry } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const emailErr = validateEmail(email);
    if (emailErr) {
      setErrorMsg(emailErr);
      return;
    }
    if (!password) {
      setErrorMsg('Enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await loginWithEmail({ email, password, rememberMe });
      onNavigate('/dashboard');
    } catch (err) {
      setErrorMsg(
        err instanceof Error && !err.message.includes('Firebase:')
          ? err.message
          : mapAuthErrorMessage(err),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      const result = await loginWithGoogle(selectedCountry);
      if (result.cancelled) {
        setInfoMsg('Google sign-in was cancelled. You can try again anytime.');
      } else {
        onNavigate('/dashboard');
      }
    } catch (err) {
      setErrorMsg(mapAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] bg-[#F8FAFC] flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8 space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Veylora
            </span>
            <ApplettekLogo size="sm" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Sign in to your account
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              A product by APPLETTEK · India & US Workspace
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg" role="alert">
            {errorMsg}
          </div>
        )}
        {infoMsg && (
          <div className="p-3.5 text-sm text-slate-700 bg-slate-100 border border-slate-200 rounded-lg">
            {infoMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F] focus:border-transparent"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <button
                type="button"
                onClick={() => onNavigate('/forgot-password')}
                className="text-xs font-medium text-[#1E3A5F] hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <div className="mt-1.5 relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3.5 py-2.5 pr-11 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F] focus:border-transparent"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-500 hover:text-slate-800"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-[#1E3A5F] focus:ring-[#1E3A5F]"
            />
            <span>Remember me on this device</span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F] disabled:opacity-60 transition-colors"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="relative flex items-center justify-center">
          <div className="border-t border-slate-200 w-full" />
          <span className="px-3 text-xs text-slate-400 bg-white">or</span>
          <div className="border-t border-slate-200 w-full" />
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handleGoogleSignIn}
          className="w-full py-2.5 px-4 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2.5"
        >
          <GoogleIcon />
          <span>Sign in with Google</span>
        </button>

        <p className="text-center text-sm text-slate-600">
          New to Veylora?{' '}
          <button
            type="button"
            onClick={() => onNavigate('/register')}
            className="font-medium text-[#1E3A5F] hover:underline"
          >
            Create Account
          </button>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage({ onNavigate }: AuthPageProps) {
  const { registerWithEmail, loginWithGoogle, selectedCountry } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [country, setCountry] = useState<CountryCode>(selectedCountry);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const nameErr = validateDisplayName(fullName);
    if (nameErr) {
      setErrorMsg(nameErr);
      return;
    }
    const emailErr = validateEmail(email);
    if (emailErr) {
      setErrorMsg(emailErr);
      return;
    }
    const passErr = validatePasswordStrength(password);
    if (passErr) {
      setErrorMsg(passErr);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg('You must accept the Terms of Service and Privacy Policy to create an account.');
      return;
    }

    setSubmitting(true);
    try {
      await registerWithEmail({ fullName, email, password, country });
      onNavigate('/dashboard');
    } catch (err) {
      setErrorMsg(
        err instanceof Error && !err.message.includes('Firebase:')
          ? err.message
          : mapAuthErrorMessage(err),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleRegister = async () => {
    setErrorMsg(null);
    if (!acceptedTerms) {
      setErrorMsg('Please accept the Terms of Service and Privacy Policy before continuing.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await loginWithGoogle(country);
      if (!res.cancelled) {
        onNavigate('/dashboard');
      }
    } catch (err) {
      setErrorMsg(mapAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] bg-[#F8FAFC] flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8 space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Veylora
            </span>
            <ApplettekLogo size="sm" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Create your Veylora account
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              A product by APPLETTEK · Verified regional access
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg" role="alert">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="reg-name" className="block text-sm font-medium text-slate-700">
              Full name
            </label>
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              required
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Aarav Sharma or Jordan Taylor"
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F] focus:border-transparent"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700">
              Email address
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F] focus:border-transparent"
            />
          </div>

          <div>
            <label htmlFor="reg-country" className="block text-sm font-medium text-slate-700">
              Country
            </label>
            <select
              id="reg-country"
              value={country}
              onChange={(e) => setCountry(e.target.value as CountryCode)}
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F] focus:border-transparent"
            >
              <option value="IN">India (INR ₹ · IST)</option>
              <option value="US">United States (USD $ · ET)</option>
            </select>
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <div className="mt-1.5 relative">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 chars, upper, lower & number"
                className="w-full px-3.5 py-2.5 pr-11 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F] focus:border-transparent"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-500 hover:text-slate-800"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="reg-confirm" className="block text-sm font-medium text-slate-700">
              Confirm password
            </label>
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F] focus:border-transparent"
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#1E3A5F] focus:ring-[#1E3A5F]"
            />
            <span className="leading-relaxed">
              I accept the{' '}
              <button
                type="button"
                onClick={() => onNavigate('/terms')}
                className="text-[#1E3A5F] font-medium hover:underline"
              >
                Terms of Service
              </button>{' '}
              and{' '}
              <button
                type="button"
                onClick={() => onNavigate('/privacy')}
                className="text-[#1E3A5F] font-medium hover:underline"
              >
                Privacy Policy
              </button>{' '}
              of Veylora by APPLETTEK.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F] disabled:opacity-60 transition-colors"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="relative flex items-center justify-center">
          <div className="border-t border-slate-200 w-full" />
          <span className="px-3 text-xs text-slate-400 bg-white">or</span>
          <div className="border-t border-slate-200 w-full" />
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handleGoogleRegister}
          className="w-full py-2.5 px-4 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2.5"
        >
          <GoogleIcon />
          <span>Continue with Google</span>
        </button>

        <p className="text-center text-sm text-slate-600">
          Already have an account?{' '}
          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="font-medium text-[#1E3A5F] hover:underline"
          >
            Sign In
          </button>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage({ onNavigate }: AuthPageProps) {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const emailErr = validateEmail(email);
    if (emailErr) {
      setErrorMsg(emailErr);
      return;
    }

    setSubmitting(true);
    try {
      await requestPasswordReset(email);
      setSubmitted(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error && !err.message.includes('Firebase:')
          ? err.message
          : 'Unable to send reset request right now. Please try again shortly.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] bg-[#F8FAFC] flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sign In</span>
          </button>
          <ApplettekLogo size="sm" />
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Reset your password
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Enter your registered email address to receive a password reset link.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg" role="alert">
            {errorMsg}
          </div>
        )}

        {submitted ? (
          <div className="space-y-4">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#1E3A5F] shrink-0 mt-0.5" />
              <div className="text-sm text-slate-700 space-y-1">
                <p className="font-semibold text-slate-900">
                  Reset instructions dispatched
                </p>
                <p className="leading-relaxed">
                  If an account exists for <span className="font-medium">{email}</span>, a
                  password reset email has been sent. Check your inbox and spam
                  folder, follow the secure link to set a new password, and return
                  here to sign in.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F] transition-colors"
            >
              Return to Sign In
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="reset-email" className="block text-sm font-medium text-slate-700">
                Registered email address
              </label>
              <input
                id="reset-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F] focus:border-transparent"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F] disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Sending Reset Link...' : 'Send Reset Instructions'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function LegalPage({
  type,
  onNavigate,
}: {
  type: 'terms' | 'privacy';
  onNavigate: (route: AppRoute) => void;
}) {
  return (
    <div className="bg-[#F8FAFC] py-14">
      <div className="max-w-3xl mx-auto px-6 bg-white border border-slate-200 rounded-xl p-8 space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('/register')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          <ApplettekLogo size="sm" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">
          {type === 'terms' ? 'Veylora Terms of Service' : 'Veylora Privacy Policy'}
        </h1>
        {type === 'terms' ? (
          <div className="space-y-4 text-sm text-slate-600 leading-relaxed">
            <p>
              Veylora is a product by APPLETTEK. By creating an account, you agree to
              provide accurate registration details, keep your authentication
              credentials confidential, and verify your email address before
              accessing protected workspace features.
            </p>
            <p>
              Veylora is currently provided as an early MVP preview. Paid
              subscriptions, recurring card billing, and live exchange market-data
              feeds remain disabled until commercial licensing and compliance checks
              are completed.
            </p>
          </div>
        ) : (
          <div className="space-y-4 text-sm text-slate-600 leading-relaxed">
            <p>
              APPLETTEK isolates personal account identifiers (such as your verified
              email address) in restricted user-owned records protected by Firebase
              Authentication and Firestore Security Rules.
            </p>
            <p>
              Your regional preferences (India / United States, currency, and
              timezone) are accessible only to your authenticated account and
              authorized support/admin personnel where strictly necessary for account
              verification or compliance review.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
