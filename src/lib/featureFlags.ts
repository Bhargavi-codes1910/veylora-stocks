const env = (import.meta as unknown as { env: Record<string, string | undefined> }).env;

/**
 * Set VITE_SIGNUPS_ENABLED=false and redeploy to close new registrations in the app.
 * This is a UI-level switch; see docs for how to also block sign-ups in Firebase itself.
 */
export const SIGNUPS_ENABLED = env.VITE_SIGNUPS_ENABLED !== 'false';
