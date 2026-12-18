import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read Firebase projectId from provisioned config (never hardcode secrets)
const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
let firebaseProjectId = '';
if (fs.existsSync(firebaseConfigPath)) {
  try {
    const raw = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8')) as { projectId?: string };
    if (raw.projectId && raw.projectId !== 'remixed-project-id') {
      firebaseProjectId = raw.projectId;
    }
  } catch {
    firebaseProjectId = '';
  }
}

if (firebaseProjectId) {
  if (!getApps().length) {
    initializeApp({ projectId: firebaseProjectId });
  } else {
    getApp();
  }
}

// ---------------------------------------------------------------------------
// Sliding-Window In-Memory Rate Limiter (Brute-Force & Abuse Protection)
// ---------------------------------------------------------------------------
interface RateBucket {
  count: number;
  resetAt: number;
}
const rateBuckets = new Map<string, RateBucket>();

function createRateLimiter(maxRequests: number, windowMs: number, bucketPrefix: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const clientIp =
      (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      'unknown';
    const key = `${bucketPrefix}:${clientIp}`;
    const now = Date.now();
    const current = rateBuckets.get(key);

    if (!current || current.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (current.count >= maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: 'Too many requests. Please wait a moment before trying again.',
        retryAfterSeconds: retryAfterSec,
      });
      return;
    }

    current.count += 1;
    next();
  };
}

// Periodically prune expired rate limit entries
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of rateBuckets.entries()) {
    if (bucket.resetAt <= now) {
      rateBuckets.delete(key);
    }
  }
}, 60_000).unref();

// ---------------------------------------------------------------------------
// CSRF / Origin & Header Protection
// ---------------------------------------------------------------------------
function verifyApiCsrfAndOrigin(req: Request, res: Response, next: NextFunction): void {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    next();
    return;
  }

  const customHeader = req.headers['x-requested-with'];
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;

  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        res.status(403).json({ error: 'Cross-origin request rejected.' });
        return;
      }
    } catch {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }
  }

  if (customHeader !== 'VeyloraWeb') {
    res.status(403).json({ error: 'Missing required request verification header.' });
    return;
  }

  next();
}

// ---------------------------------------------------------------------------
// Firebase ID Token Verification Middleware (Zero IAM needed for verifyIdToken)
// ---------------------------------------------------------------------------
interface AuthenticatedRequest extends Request {
  authUser?: {
    uid: string;
    email: string | null;
    emailVerified: boolean;
    signInProvider: string | null;
    issuedAt: number;
    expiresAt: number;
  };
}

async function requireFirebaseToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (!firebaseProjectId) {
    res.status(503).json({ error: 'Authentication service is not configured yet.' });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 8192) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }

  try {
    const decoded = await getAuth().verifyIdToken(idToken);
    req.authUser = {
      uid: decoded.uid,
      email: typeof decoded.email === 'string' ? decoded.email : null,
      emailVerified: Boolean(decoded.email_verified),
      signInProvider: decoded.firebase?.sign_in_provider ?? null,
      issuedAt: decoded.iat,
      expiresAt: decoded.exp,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Session token could not be verified. Please sign in again.' });
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);

  // Strict payload limit
  app.use(express.json({ limit: '32kb' }));

  // Enterprise security headers (iframe-compatible for AI Studio preview)
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=(), payment=()');
    res.setHeader('X-XSS-Protection', '0');
    if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  const generalApiLimiter = createRateLimiter(90, 60_000, 'api-general');
  const authGuardLimiter = createRateLimiter(12, 60_000, 'api-auth');

  app.use('/api', generalApiLimiter);
  app.use('/api', verifyApiCsrfAndOrigin);

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'veylora-web-mvp', paymentsEnabled: false });
  });

  // Brute-force / rate-limit preflight for auth actions
  app.post('/api/security/auth-attempt-guard', authGuardLimiter, (req: Request, res: Response) => {
    const { action, country } = req.body as { action?: unknown; country?: unknown };
    const allowedActions = ['login', 'register', 'reset'];
    const allowedCountries = ['IN', 'US'];

    if (typeof action !== 'string' || !allowedActions.includes(action)) {
      res.status(400).json({ error: 'Invalid authentication action.' });
      return;
    }
    if (country !== undefined && (typeof country !== 'string' || !allowedCountries.includes(country))) {
      res.status(400).json({ error: 'Unsupported country selection.' });
      return;
    }

    res.json({
      allowed: true,
      notice:
        action === 'reset'
          ? 'If an account matches that address, password reset instructions will be dispatched.'
          : 'Request validated.',
    });
  });

  // Server-side Firebase ID token verification endpoint
  app.get('/api/security/session-verify', requireFirebaseToken, (req: AuthenticatedRequest, res: Response) => {
    res.json({
      serverVerified: true,
      user: req.authUser,
    });
  });

  // Authoritative India & US Exchange Schedule Metadata (no live market-data feed enabled yet)
  app.get('/api/markets/schedules', (_req: Request, res: Response) => {
    res.json({
      liveMarketDataEnabled: false,
      notice: 'Production market-data feeds remain disabled until exchange licensing is finalized.',
      regions: {
        IN: {
          countryCode: 'IN',
          countryName: 'India',
          currency: 'INR',
          locale: 'en-IN',
          timezone: 'Asia/Kolkata',
          timezoneAbbr: 'IST',
          exchanges: [
            { name: 'NSE (National Stock Exchange)', session: '09:15 - 15:30 IST', days: 'Mon - Fri' },
            { name: 'BSE (Bombay Stock Exchange)', session: '09:15 - 15:30 IST', days: 'Mon - Fri' },
          ],
        },
        US: {
          countryCode: 'US',
          countryName: 'United States',
          currency: 'USD',
          locale: 'en-US',
          timezone: 'America/New_York',
          timezoneAbbr: 'ET',
          exchanges: [
            { name: 'NYSE (New York Stock Exchange)', session: '09:30 - 16:00 ET', days: 'Mon - Fri' },
            { name: 'NASDAQ', session: '09:30 - 16:00 ET', days: 'Mon - Fri' },
          ],
        },
      },
    });
  });

  // Billing & Payment Architecture Readiness (all live payments disabled)
  app.get('/api/billing/readiness', (_req: Request, res: Response) => {
    res.json({
      paymentsEnabled: false,
      statusMessage:
        'Live payment processing is disabled until business entity verification, payment gateway onboarding, and legal reviews are complete.',
      providers: {
        US: {
          recurringCandidate: 'Stripe (Hosted Checkout + Verified Server Webhooks)',
          manualOption: 'Zelle (Optional US manual verification only; recurring billing unsupported)',
          status: 'DISABLED_PENDING_VERIFICATION',
        },
        IN: {
          recurringCandidate: 'Razorpay (Tokenized Subscriptions / e-Mandate + Server Webhooks)',
          manualOption: null,
          status: 'DISABLED_PENDING_VERIFICATION',
        },
      },
    });
  });

  // Explicitly disabled webhook endpoint
  app.post('/api/billing/webhook-stub', (_req: Request, res: Response) => {
    res.status(503).json({
      error: 'Payment webhooks are disabled until merchant accounts and signing secrets are verified.',
    });
  });

  // Reject unknown /api/* routes cleanly without falling through to SPA HTML
  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Veylora server listening on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
