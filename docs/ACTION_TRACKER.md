# Veylora by APPLETTEK — Review Action Tracker

Source: APPLETTEK website review comments (President, APPLETTEK). Prepared 27 Dec 2026.
Target dates are **proposed** and must be confirmed by management. Programme end: February 2027 (90-Day Mission).

**Owner key:** DEV = Bharu (developer) · LEGAL = APPLETTEK legal counsel · MGMT = Ramakrishna Atmakuri / APPLETTEK management · SEC = external security reviewer (to be appointed)

## A. What was checked against the actual code and live system (VERIFIED)

| Finding | Evidence | Result |
|---|---|---|
| Home page showed Pro at ₹1,499 and $19; pricing page showed ₹249 and $4 | Hardcoded values in `LandingPage.tsx` and `region.ts`; live plan catalog from backend | **Confirmed. Fixed in this change set** (home page now reads the same plan catalog; static fallback synchronised) |
| Terms of Service and Privacy Policy incomplete | `LegalPage` held two short paragraphs each | **Confirmed. Expanded to full drafts** with open items in [brackets]. **Not legally reviewed.** |
| No financial disclaimer | Only a security non-certification note existed | **Confirmed. Disclaimer added to the footer of every page** (recommended wording used). |
| No AI recommendations, Buy/Sell/Hold, or AI features | Source search found none | **Compliant today.** Do not add "AI" branding or features until built, tested and approved. |
| Commercial payments disabled | Backend refuses live keys unless `LIVE_PAYMENTS_ENABLED=true` (currently false); health endpoint reports `livePaymentsEnabled:false` | **Confirmed.** Test-mode checkout is reachable, so a "test mode, no real charges" banner was added. |
| Live market data disabled | Health endpoint reports `liveMarketDataEnabled:false`, `dataSource:DEMO`; pages labelled "Demonstration" | **Confirmed.** |
| No official contact or support details on the site | No contact/mailto in source | **Confirmed. Open** (needs details from APPLETTEK). |
| No self-service account deletion | No delete-account code in source | **Confirmed. Open.** |
| Plan limits (watchlists/alerts/seats) not enforced | Limits are stored and shown only | **Confirmed. Open.** |
| Email verification works | Verification screen and successful sign-in observed | **Verified working.** |

## B. NOT independently verified (needs testing or a decision outside the code)

Trademark clearance of the name · SEC/Texas regulatory classification · market-data licensing terms · penetration test and vulnerability assessment · Firestore rules and cross-user isolation under attack (a rules test file exists in the repo but was not run) · password recovery · Google sign-in end to end · alert delivery · market holidays/DST accuracy · mobile responsiveness and accessibility audit · backup and recovery · Maven unit tests (written, not run by me).

## C. Action tracker

| Defect ID | Requirement | Priority | Assigned | Target date (proposed) | Status | QA results | Closure evidence |
|---|---|---|---|---|---|---|---|
| 01 | Trademark check; finalize product name | P0 | MGMT + LEGAL | 15 Jan 2027 | Open (not a code task) | Not tested | Trademark search report; approved name |
| 02 | Sync USA pricing | P0 | DEV | 30 Dec 2026 | Fixed, awaiting deploy | Code verified; pending live retest | Screenshot home vs pricing page |
| 03 | Sync India pricing | P0 | DEV | 30 Dec 2026 | Fixed, awaiting deploy | Code verified; pending live retest | Screenshot home vs pricing page |
| 04 | Complete Terms of Service | P0 | LEGAL + DEV | 20 Jan 2027 | Draft written; legal review pending | Not legally reviewed | Signed-off text published |
| 05 | Complete Privacy Policy | P0 | LEGAL + DEV | 20 Jan 2027 | Draft written; legal review pending | Not legally reviewed | Signed-off text published |
| 06 | Financial disclaimer on all pages | P0 | DEV (+ LEGAL approval) | 30 Dec 2026 | Fixed, awaiting deploy; wording needs legal approval and brand update | Pending live check | Footer on every page |
| 07 | Market data licensing before live prices | P0 | MGMT + LEGAL | 31 Jan 2027 | Open; live data stays disabled | n/a | Signed data licence |
| 08 | SEC and Texas compliance | P0 | LEGAL | 31 Jan 2027 | Open (not a code task) | Not tested | Counsel opinion |
| 09 | Restrict personalized Buy/Sell/Hold | P0 | DEV + LEGAL | Ongoing | No such feature exists | Source search: none found | Release checklist item |
| 10 | Production security, vulnerability scan, penetration test | P0 | SEC + DEV | 15 Feb 2027 | Open | Not tested | Independent test report |
| 11 | Keep payments disabled until compliance and testing | P0 | DEV + MGMT | Ongoing | Held: live keys refused; test banner added | Test-mode payments passed (India card, webhook setup pending verification) | Written go-live approval |
| 12 | Validate Firestore rules, RBAC, API security, user isolation | P0 | DEV + SEC | 31 Jan 2027 | Open | Not tested | Rules test run and review report |
| P1-a | Show data sources and timestamps; label demo/delayed/real-time | P1 | DEV | 15 Jan 2027 | Partly done (demo labels exist) | Not tested | Screenshots per data type |
| P1-b | Verify market holidays, early closes, DST | P1 | DEV | 31 Jan 2027 | Open | Not tested | Test cases for NSE/BSE/NYSE/NASDAQ |
| P1-c | Test verification, password recovery, Google sign-in | P1 | DEV | 10 Jan 2027 | Verification works; others open | Partly tested | Test log |
| P1-d | Account and data deletion | P1 | DEV + LEGAL | 31 Jan 2027 | Built, awaiting deploy and live test (Dashboard > Profile & Region > Delete account). Payment records kept anonymized | Not tested live | Test deletion with a throwaway account; retention wording approved by LEGAL |
| P1-e | Alert create/modify/cancel/delivery | P1 | DEV | 31 Jan 2027 | Create and pause/delete shown in demo; delivery not built | Partly tested | Delivery test |
| P1-f | Enforce subscription limits | P1 | DEV | 31 Jan 2027 | Alert limit enforced in the app (not server-side). Watchlist count and team seats not enforced (single watchlist, no team accounts yet) | Not tested live | Create alerts past the limit on Free plan |
| P1-g | Cancellation, refunds, payment history | P1 | DEV | 15 Jan 2027 | Built; cancellation and refund untested | Payment history seen | Test-mode cancel and refund runs |
| P1-h | Official contact information and support | P1 | MGMT (details) + DEV | 10 Jan 2027 | Interim contact added (info@applettek.com, +1 (847) 722-4913) in footer, Terms and Privacy. Still needed: postal address, grievance officer name | Pending live check | Footer and legal pages show contact |
| P1-i | Mobile, accessibility, performance | P1 | DEV | 15 Feb 2027 | Open | Not tested | Lighthouse and device test report |
| P1-j | Friendly errors when backend is unavailable | P1 | DEV | 15 Jan 2027 | Partly done (loading and error messages on billing pages) | Partly tested | Outage simulation |
| AI | No AI claims until built and approved | P0 | MGMT + DEV | Ongoing | Compliant today | Source search | Release checklist |
| SEC-1 | MFA for admin accounts | P0 | DEV | 31 Jan 2027 | Open (MFA currently "recommended") | n/a | Admin MFA enforced |
| SEC-2 | Secret management, monitoring, incident response, backups | P0 | DEV + SEC | 15 Feb 2027 | Secrets kept in Render env vars; rest open | Partly verified | Runbook and restore test |

## D. Sign-up control

**Current state (29 Dec 2026): new registrations are PAUSED** (`VITE_SIGNUPS_ENABLED=false`) pending the legal items below, in line with the review's "production onboarding: HOLD". Existing accounts can still sign in. To reopen, set it to `true` and redeploy.

New registrations can be closed by setting `VITE_SIGNUPS_ENABLED=false` in `.env.production` and redeploying. This is an app-level switch only. To also block sign-ups in Firebase itself, use Firebase Console > Authentication > Settings > User actions (if available on the project's plan).

## E. Findings about the APPLETTEK website (checked 29 Dec 2026)

- The contact page header on applettek.com shows leftover website-template placeholders (a Gmail address, a +125 number, a UK map code, lorem ipsum). These are **not** company details and are not used in Veylora. The real contact details used are info@applettek.com and +1 (847) 722-4913.
- The website footer credits "ALL DGM Solutions". Whether this is the registered legal entity or the web agency is **unconfirmed**; Veylora legal pages keep "APPLETTEK" until MGMT confirms the registered entity name and address.
- applettek.com privacy policy is the unedited WordPress template (comments, Gravatar). It does not describe Veylora and was not reused. Veylora has its own draft policy.
- No grievance officer, governing law, terms or refund policy is published on applettek.com. These need MGMT/LEGAL decisions.
- UK GDPR applies only if Veylora serves UK users; supported regions are India and the US. LEGAL to confirm.

## F. Release decision (as stated in the review; unchanged by this work)

Public demo without new account collection: conditional GO · Production onboarding: HOLD · Paid subscriptions: NO-GO · Live market data: NO-GO · AI recommendations: HOLD.
