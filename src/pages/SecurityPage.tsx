import { useState } from 'react';
import { CheckCircle2, Clock, Shield } from 'lucide-react';

interface ChecklistItem {
  id: string;
  layer: 'Identity & Access' | 'Application Security' | 'Google Cloud Infrastructure' | 'Database Security';
  title: string;
  status: 'implemented_mvp' | 'requires_prod_config';
  detail: string;
}

const SECURITY_CHECKLIST: ChecklistItem[] = [
  {
    id: 'auth-providers',
    layer: 'Identity & Access',
    title: 'Firebase Auth (Email/Password + Google Sign-In) & Email Verification Gate',
    status: 'implemented_mvp',
    detail: 'Implemented in MVP. Unverified email accounts are blocked from Firestore profile writes and redirected to verification.',
  },
  {
    id: 'rbac',
    layer: 'Identity & Access',
    title: 'Role-Based Access Control (USER, SUPPORT, ADMIN) with Privilege Escalation Lock',
    status: 'implemented_mvp',
    detail: 'Firestore rules prevent users from assigning or elevating their own role or subscription tier.',
  },
  {
    id: 'mfa',
    layer: 'Identity & Access',
    title: 'Multi-Factor Authentication (TOTP / SMS MFA) Enforcement',
    status: 'requires_prod_config',
    detail: 'MFA posture tracking is in place; Firebase Identity Platform MFA enrollment requires production console activation.',
  },
  {
    id: 'server-token',
    layer: 'Identity & Access',
    title: 'Server-Side Firebase ID Token Verification (/api/security/session-verify)',
    status: 'implemented_mvp',
    detail: 'Express backend verifies Bearer JWT tokens via firebase-admin verifyIdToken() with zero hardcoded secrets.',
  },
  {
    id: 'rate-limit-csrf',
    layer: 'Application Security',
    title: 'API Rate Limiting, Brute-Force Guard, CSRF Origin Checks & Security Headers',
    status: 'implemented_mvp',
    detail: 'Implemented in server.ts with sliding-window IP throttling, X-Requested-With / Origin validation, nosniff, and HSTS.',
  },
  {
    id: 'input-xss',
    layer: 'Application Security',
    title: 'Strict Schema Input Validation & Output Encoding (XSS Prevention)',
    status: 'implemented_mvp',
    detail: 'Input lengths and regex patterns match firebase-blueprint.json; React safe JSX bindings prevent raw HTML injection.',
  },
  {
    id: 'firestore-rules',
    layer: 'Database Security',
    title: 'Hardened Firestore Security Rules & Split PII Isolation',
    status: 'implemented_mvp',
    detail: 'Email PII isolated in users/{uid}/private/profile; ownership enforced on reads/writes; ESLint security-rules clean.',
  },
  {
    id: 'audit-logs',
    layer: 'Database Security',
    title: 'Append-Only Security Audit Logs (auditLogs)',
    status: 'implemented_mvp',
    detail: 'Immutable audit records capture auth, preference updates, and admin/billing actions; client updates/deletes denied.',
  },
  {
    id: 'cloud-sql-vpc',
    layer: 'Google Cloud Infrastructure',
    title: 'Cloud SQL Private VPC Connectivity, Automated Backups & Parameterized Queries',
    status: 'requires_prod_config',
    detail: 'Planned for production phase. Requires Cloud SQL instance, VPC connector, and Drizzle/pg parameterized queries.',
  },
  {
    id: 'gcp-iam-secrets',
    layer: 'Google Cloud Infrastructure',
    title: 'GCP Secret Manager, Least-Privilege Dedicated Service Identities & Cloud Run',
    status: 'requires_prod_config',
    detail: 'Requires dedicated production GCP project, IAM role bindings, and Secret Manager rotation for Razorpay keys.',
  },
  {
    id: 'cloud-logging-scan',
    layer: 'Google Cloud Infrastructure',
    title: 'Cloud Logging, Cloud Monitoring Alerts, Dependency & Penetration Testing',
    status: 'requires_prod_config',
    detail: 'Requires production log sinks, uptime alerts, SAST/DAST scanning, and third-party penetration testing before launch.',
  },
];

export function SecurityPage() {
  const [filter, setFilter] = useState<'all' | 'implemented_mvp' | 'requires_prod_config'>('all');

  const filtered = SECURITY_CHECKLIST.filter((item) =>
    filter === 'all' ? true : item.status === filter,
  );

  return (
    <div className="bg-[#F8FAFC] py-14">
      <div className="max-w-5xl mx-auto px-6 space-y-10">
        <div className="space-y-3 max-w-3xl">
          <span className="text-xs font-medium text-slate-500">
            Security & Readiness Transparency
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Defense-in-Depth Security Architecture
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            PulseStocks AI 360 is engineered using Google Cloud and Firebase security principles.
            To remain fully transparent, this page distinguishes active MVP controls
            from infrastructure items that still require production configuration and
            independent security testing.
          </p>
        </div>

        {/* Honest Non-Certification Disclaimer */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex items-start gap-4">
          <Shield className="w-5 h-5 text-[#1E3A5F] shrink-0 mt-0.5" />
          <div className="text-sm text-slate-700 space-y-1">
            <p className="font-semibold text-slate-900">
              MVP Security Posture Disclosure (Not Yet Certified)
            </p>
            <p className="leading-relaxed">
              PulseStocks AI 360 does not claim SOC 2, ISO 27001, PCI-DSS, or complete production
              certification at this MVP stage. Sensitive payment gateways, Cloud SQL
              private networking, MFA enforcement, and formal penetration tests must be
              completed before onboarding live customer funds or regulated financial data.
            </p>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                filter === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Controls ({SECURITY_CHECKLIST.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('implemented_mvp')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                filter === 'implemented_mvp'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Active in MVP ({SECURITY_CHECKLIST.filter((i) => i.status === 'implemented_mvp').length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('requires_prod_config')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                filter === 'requires_prod_config'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Needs Production Setup ({SECURITY_CHECKLIST.filter((i) => i.status === 'requires_prod_config').length})
            </button>
          </div>
        </div>

        {/* Checklist Table */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="divide-y divide-slate-200">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="text-xs text-slate-500">{item.layer}</div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    {item.title}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                    {item.detail}
                  </p>
                </div>

                <div className="shrink-0 flex items-center gap-1.5 text-xs font-medium">
                  {item.status === 'implemented_mvp' ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Active in MVP</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-amber-700">
                      <Clock className="w-4 h-4" />
                      <span>Production Setup Required</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
