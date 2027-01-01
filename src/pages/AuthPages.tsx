import React, { useState } from 'react';
import { Eye, EyeOff, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { ApplettekLogo } from '../components/ApplettekLogo';
import { useAuth } from '../context/AuthContext';
import { SIGNUPS_ENABLED } from '../lib/featureFlags';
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
              PulseStocks AI 360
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
          New to PulseStocks AI 360?{' '}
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


  if (!SIGNUPS_ENABLED) {
    return (
      <div className="bg-[#F8FAFC] py-14">
        <div className="max-w-md mx-auto px-6 bg-white border border-slate-200 rounded-xl p-8 space-y-4 text-center">
          <h1 className="text-2xl font-bold text-slate-900">New registrations are closed</h1>
          <p className="text-sm text-slate-600">
            PulseStocks AI 360 is not accepting new accounts right now. Existing users can sign in as usual.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="px-4 py-2.5 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F]"
          >
            Sign in
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-8rem)] bg-[#F8FAFC] flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8 space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <span className="text-lg font-bold tracking-tight text-slate-900">
              PulseStocks AI 360
            </span>
            <ApplettekLogo size="sm" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Create your PulseStocks AI 360 account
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
              of PulseStocks AI 360 by APPLETTEK.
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
          {type === 'terms' ? 'PulseStocks AI 360 Terms of Service' : 'PulseStocks AI 360 Privacy Policy'}
        </h1>
        <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
          Draft for legal review. These terms are being finalized and have not yet been approved by
          APPLETTEK's legal counsel. Items in [square brackets] are still to be confirmed.
        </p>
        <div className="space-y-5 text-sm text-slate-600 leading-relaxed">
          {(type === 'terms' ? TERMS_SECTIONS : PRIVACY_SECTIONS).map((section) => (
            <section key={section.title} className="space-y-1.5">
              <h2 className="text-base font-semibold text-slate-900">{section.title}</h2>
              {section.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

interface LegalSection {
  title: string;
  body: string[];
}

const TERMS_SECTIONS: LegalSection[] = [
  {
    title: '1. About PulseStocks AI 360',
    body: [
      'PulseStocks AI 360 is a stock market monitoring and price alert service provided by APPLETTEK, a Texas-based company ("we", "us"). It lets you explore market information for India (NSE, BSE) and the United States (NASDAQ, NYSE), keep watchlists, set price alerts and manage a subscription.',
      'PulseStocks AI 360 is currently an early preview. Some data and features are demonstrations and are labelled as such.',
    ],
  },
  {
    title: '2. Not investment advice',
    body: [
      'PulseStocks AI 360 provides market monitoring, research and educational information only. It does not provide personalized investment advice, recommendations to buy, sell or hold any security, or brokerage services.',
      'Market information may be delayed, illustrative or inaccurate. Investing involves risk, including loss of principal. You are solely responsible for your investment decisions and should consult a licensed adviser where appropriate.',
    ],
  },
  {
    title: '3. Accounts',
    body: [
      'You must provide accurate registration details, keep your credentials confidential, and verify your email address before using protected features. You are responsible for activity on your account. You must be at least 18 years old.',
    ],
  },
  {
    title: '4. Market data and alerts',
    body: [
      'Prices and charts shown as demonstration, delayed or real-time data are labelled with their source and timestamp where available. Live exchange data is not offered until the required data licences are in place.',
      'Alerts are provided on a best-effort basis. We do not guarantee that an alert will be triggered, delivered on time or at all.',
    ],
  },
  {
    title: '5. Subscriptions and payments',
    body: [
      'Paid plans (Pro, Premium, Teams) are billed monthly in Indian rupees (India) or US dollars (United States). Payments are processed by our third-party payment provider, Razorpay. We never receive or store your card number or CVV.',
      'Paid subscriptions are not yet commercially available. While payments run in test mode, no real money is charged.',
      'You can cancel at any time; access continues until the end of the paid period. Refunds: all payments are final and non-refundable once paid, except where a refund is required by applicable law. Cancelling stops future renewals but does not refund the current period. Questions about a charge: info@applettek.com.',
    ],
  },
  {
    title: '6. Acceptable use',
    body: [
      'You must not misuse the service, attempt to access other users\' data, interfere with its security, scrape it at scale, or submit confidential banking or brokerage credentials.',
    ],
  },
  {
    title: '7. AI features',
    body: [
      'PulseStocks AI 360 does not currently provide AI-generated content. If AI features are added, they will be informational only, may be inaccurate, will not guarantee returns, and will not give personalized investment recommendations.',
    ],
  },
  {
    title: '8. Intellectual property',
    body: [
      'PulseStocks AI 360, its design and software belong to APPLETTEK. Market data and logos remain the property of their respective owners. You receive a limited, non-transferable right to use the service for your personal or internal business use.',
    ],
  },
  {
    title: '9. Disclaimers and liability',
    body: [
      'The service is provided "as is" without warranties of any kind. To the extent permitted by law, APPLETTEK is not liable for investment losses or indirect or consequential damages arising from use of the service. [Liability cap to be confirmed by legal counsel.]',
    ],
  },
  {
    title: '10. Termination and changes',
    body: [
      'You may close your account at any time. We may suspend accounts that breach these terms. We may update these terms and will post the new version here; continued use means you accept the update.',
    ],
  },
  {
    title: '11. Governing law and contact',
    body: [
      'These terms are governed by the laws of the State of Texas, United States, without regard to conflict-of-law rules, and disputes are subject to the courts located in Texas [county and venue wording to be confirmed by legal counsel]. This does not remove any mandatory consumer rights you have under the law of your country of residence. Contact APPLETTEK at info@applettek.com or +1 (847) 722-4913. Postal address: PV3M+X68, Welshpool, United Kingdom (APPLETTEK also operates from Hyderabad, India).',
    ],
  },
];

const PRIVACY_SECTIONS: LegalSection[] = [
  {
    title: '1. Who we are',
    body: [
      'PulseStocks AI 360 is operated by APPLETTEK. This policy explains what personal data we collect, why, who we share it with, how long we keep it, and your rights.',
    ],
  },
  {
    title: '2. Data we collect',
    body: [
      'Account data: your name and email address, and your sign-in method (email and password, or Google). Passwords are handled by Firebase Authentication and are never visible to us.',
      'Preferences: your country, currency, time zone and security settings.',
      'Product data: watchlists and price alerts you create.',
      'Payment data: plan, amount, currency, status, provider transaction identifiers and invoices. We do not collect or store card numbers or CVV values; these are handled by the payment provider.',
      'Security data: audit events such as sign-in verification and profile changes, and technical data such as IP address and device information needed to protect the service.',
    ],
  },
  {
    title: '3. How we use your data',
    body: [
      'To create and secure your account, provide the service, process subscriptions and send invoices, prevent fraud and abuse, comply with legal obligations, and improve reliability. We do not sell your personal data.',
    ],
  },
  {
    title: '4. Who we share it with',
    body: [
      'Service providers acting for us: Google Firebase (authentication, database and hosting), our backend and database hosting providers, and our payment provider Razorpay. They may process data in countries other than yours.',
      'We may disclose data where required by law or to protect rights and security.',
    ],
  },
  {
    title: '5. How long we keep it',
    body: [
      'We keep account data while your account is active. After you request deletion we delete or anonymize it within 30 days, except records we must keep for tax, accounting or legal reasons (for example invoices and payment records), which we keep for the period required by applicable law [period to be confirmed by legal counsel].',
    ],
  },
  {
    title: '6. Your rights',
    body: [
      'Subject to applicable law (including India\'s Digital Personal Data Protection Act, 2023, and US state privacy laws), you may request access to, correction of, or deletion of your personal data, withdraw consent, and raise a grievance. To make a request, email info@applettek.com. Grievance Officer: Ramakrishna Atmakuri, President, APPLETTEK, hr@applettek.com.',
      'You can delete your account yourself from Dashboard, Profile & Region. This removes your sign-in account, profile, watchlist and alerts and cancels any paid plan. Payment records and invoices are kept in anonymized form for tax and legal reasons, and security audit logs are retained.',
    ],
  },
  {
    title: '7. Security',
    body: [
      'We use Firebase Authentication, access rules that isolate each user\'s data, server-side verification of sign-in tokens and encrypted connections (HTTPS). No system is perfectly secure, and independent security testing is still to be completed.',
    ],
  },
  {
    title: '8. Cookies and local storage',
    body: [
      'We use essential browser storage to keep you signed in and remember your preferences. We do not use advertising trackers. [Analytics usage to be confirmed.]',
    ],
  },
  {
    title: '9. Children, changes and contact',
    body: [
      'PulseStocks AI 360 is not intended for anyone under 18. We will post updates to this policy on this page. Contact: info@applettek.com, +1 (847) 722-4913. Postal address: PV3M+X68, Welshpool, United Kingdom (APPLETTEK also operates from Hyderabad, India).',
    ],
  },
];
