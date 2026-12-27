export const BLUEPRINT_LIMITS = {
  displayNameMin: 2,
  displayNameMax: 100,
  emailMax: 254,
  emailRegex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  transferRefMin: 4,
  transferRefMax: 64,
  transferRefRegex: /^[a-zA-Z0-9\-_]+$/,
  zelleHandleMax: 120,
  businessNameMin: 2,
  businessNameMax: 120,
  noticeMin: 10,
  noticeMax: 500,
  reviewerNotesMax: 300,
  timezoneRegex: /^[a-zA-Z0-9_\-/]+$/,
} as const;

export function sanitizeText(value: string, maxLength: number): string {
  return value.replace(/[<>]/g, '').trim().slice(0, maxLength);
}

export function validateDisplayName(name: string): string | null {
  const cleaned = name.trim();
  if (cleaned.length < BLUEPRINT_LIMITS.displayNameMin) {
    return 'Full name must be at least 2 characters.';
  }
  if (cleaned.length > BLUEPRINT_LIMITS.displayNameMax) {
    return 'Full name must be 100 characters or fewer.';
  }
  return null;
}

export function validateEmail(email: string): string | null {
  const cleaned = email.trim();
  if (!cleaned || cleaned.length > BLUEPRINT_LIMITS.emailMax || !BLUEPRINT_LIMITS.emailRegex.test(cleaned)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Include uppercase, lowercase, and numeric characters.';
  }
  return null;
}

export function validateTransferReference(ref: string): string | null {
  const cleaned = ref.trim();
  if (
    cleaned.length < BLUEPRINT_LIMITS.transferRefMin ||
    cleaned.length > BLUEPRINT_LIMITS.transferRefMax ||
    !BLUEPRINT_LIMITS.transferRefRegex.test(cleaned)
  ) {
    return 'Reference must be 4–64 characters using letters, numbers, hyphens, or underscores.';
  }
  return null;
}

export function mapAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please verify your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in or reset your password.';
    case 'auth/weak-password':
      return 'Password does not meet security requirements (minimum 8 characters with letters and numbers).';
    case 'auth/too-many-requests':
      return 'Too many sign-in attempts. Access is temporarily throttled for account protection.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in was cancelled before completion.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
    case 'auth/operation-not-allowed':
      return 'This sign-in provider is not yet enabled in the Firebase Console (Authentication -> Sign-in method).';
    case 'auth/signups-closed':
      return 'New registrations are currently closed. Existing users can sign in.';
    case 'auth/network-request-failed':
      return 'Network connection error while contacting authentication servers.';
    default:
      return 'Unable to complete authentication right now. Please try again.';
  }
}
