import { useState } from 'react';
import { ApplettekLogo } from '../components/ApplettekLogo';
import type { AppRoute } from '../types/veylora';

interface AboutPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="bg-[#F8FAFC] py-14">
      <div className="max-w-5xl mx-auto px-6 space-y-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-7 space-y-5">
            <div className="text-xs text-slate-500">
              <span>About PulseStocks AI 360</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>A product by APPLETTEK</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              Built by APPLETTEK for transparent cross-border financial workflows.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              PulseStocks AI 360 is developed by APPLETTEK to give investors, founders, and
              advisory teams across India and the United States a single,
              trustworthy workspace for regional market timing, currency-aware
              planning, and verifiable account governance.
            </p>
            <p className="text-base text-slate-600 leading-relaxed">
              Rather than launching with fragile shortcuts, we prioritize explicit
              security boundaries, honest readiness disclosures, and clean separation
              between customer regions before activating commercial billing or live
              exchange feeds.
            </p>
            <div className="pt-2">
              <ApplettekLogo size="lg" showTagline />
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="h-full min-h-[280px] rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
              {!imgFailed ? (
                <img
                  src="/src/assets/images/about_crossborder_workspace_1797141130818.jpg"
                  alt="Executive desk with dual-timezone clock and architectural planning documents"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-8 text-slate-300 text-sm">
                  APPLETTEK Engineering Workspace
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-slate-200 pt-10">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Dual-Region Engineering
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              First-class support for Indian Rupee (INR / IST) and US Dollar (USD / ET)
              date, currency, and exchange-session standards.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Defense-in-Depth Posture
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Firebase Authentication, verified email gates, least-privilege Firestore
              rules, server-side token checks, and append-only audit trails.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Measured Rollout
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Production payments and market-data APIs remain intentionally disabled
              until entity compliance and security audits complete.
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Explore PulseStocks AI 360 security and pricing architecture
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Review our India & US billing plan or inspect our security readiness checklist.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/pricing')}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              View Pricing
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/security')}
              className="px-4 py-2 text-sm font-medium text-white bg-[#0F172A] rounded-lg hover:bg-[#1E3A5F] transition-colors"
            >
              Security Center
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
