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
| 01 | Trademark check; finalize product name | P0 | MGMT + LEGAL | 15 Jan 2027 | Site renamed to PulseStocks AI 360 on 1 Jan 2027 on management direction. **Trademark clearance NOT done.** "AI" is in the name but the product has no AI features; marketing copy must not claim AI capabilities until built and approved | Not tested | Trademark search report; approved name |
| 02 | Sync USA pricing | P0 | DEV | 30 Dec 2026 | Fixed, awaiting deploy | Code verified; pending live retest | Screenshot home vs pricing page |
| 03 | Sync India pricing | P0 | DEV | 30 Dec 2026 | Fixed, awaiting deploy | Code verified; pending live retest | Screenshot home vs pricing page |
| 04 | Complete Terms of Service | P0 | LEGAL + DEV | 20 Jan 2027 | Draft complete with management decisions (Texas law, no refunds, grievance officer); legal review pending | Not legally reviewed | Signed-off text published |
| 05 | Complete Privacy Policy | P0 | LEGAL + DEV | 20 Jan 2027 | Draft complete with grievance officer named; legal review pending | Not legally reviewed | Signed-off text published |
| 06 | Financial disclaimer on all pages | P0 | DEV (+ LEGAL approval) | 30 Dec 2026 | Fixed, awaiting deploy; wording needs legal approval and brand update | Pending live check | Footer on every page |
| 07 | Market data licensing before live prices | P0 | MGMT + LEGAL | 31 Jan 2027 | Open; live data stays disabled | n/a | Signed data licence |
| 08 | SEC and Texas compliance | P0 | LEGAL | 31 Jan 2027 | Open (not a code task) | Not tested | Counsel opinion |
| 09 | Restrict personalized Buy/Sell/Hold | P0 | DEV + LEGAL | Ongoing | No such feature exists | Source search: none found | Release checklist item |
| 10 | Production security, vulnerability scan, penetration test | P0 | SEC + DEV | 15 Feb 2027 | Open | Not tested | Independent test report |
| 11 | Keep payments disabled until compliance and testing | P0 | DEV + MGMT | Ongoing | Held: live keys refused; test banner added | Test-mode payments passed (India card, webhook setup pending verification) | Written go-live approval |
| 12 | Validate Firestore rules, RBAC, API security, user isolation | P0 | DEV + SEC | 31 Jan 2027 | Open | Not tested | Rules test run and review report |
| P1-a | Show data sources and timestamps; label demo/delayed/real-time | P1 | DEV | 15 Jan 2027 | Partly done (demo labels exist) | Not tested | Screenshots per data type |
| P1-b | Verify market holidays, early closes, DST | P1 | DEV | 31 Jan 2027 | Open | Not tested | Test cases for NSE/BSE/NYSE/NASDAQ |
| P1-c | Test verification, password recovery, Google sign-in | P1 | DEV | 10 Jan 2027 | Done: developer confirmed email verification, password reset and Google sign-in work (29 Dec 2026) | Confirmed by developer; not independently tested | Test log |
| P1-d | Account and data deletion | P1 | DEV + LEGAL | 31 Jan 2027 | Built, awaiting deploy and live test (Dashboard > Profile & Region > Delete account). Payment records kept anonymized | Not tested live | Test deletion with a throwaway account; retention wording approved by LEGAL |
| P1-e | Alert create/modify/cancel/delivery | P1 | DEV | 31 Jan 2027 | Create and pause/delete shown in demo; delivery not built | Partly tested | Delivery test |
| P1-f | Enforce subscription limits | P1 | DEV | 31 Jan 2027 | Alert limit enforced in the app (not server-side). Watchlist count and team seats not enforced (single watchlist, no team accounts yet) | Not tested live | Create alerts past the limit on Free plan |
| P1-g | Cancellation, refunds, payment history | P1 | DEV | 15 Jan 2027 | Built; cancellation and refund untested | Payment history seen | Test-mode cancel and refund runs |
| P1-h | Official contact information and support | P1 | MGMT (details) + DEV | 10 Jan 2027 | Done: info@applettek.com, +1 (847) 722-4913 in footer, Terms and Privacy; postal address supplied by management added to Terms and Privacy. Still needed: grievance officer name | Seen live | Footer and legal pages show contact |
| P1-i | Mobile, accessibility, performance | P1 | DEV | 15 Feb 2027 | Open | Not tested | Lighthouse and device test report |
| P1-j | Friendly errors when backend is unavailable | P1 | DEV | 15 Jan 2027 | Partly done (loading and error messages on billing pages) | Partly tested | Outage simulation |
| AI | No AI claims until built and approved | P0 | MGMT + DEV | Ongoing | Compliant today | Source search | Release checklist |
| SEC-1 | MFA for admin accounts | P0 | DEV | 31 Jan 2027 | Open (MFA currently "recommended") | n/a | Admin MFA enforced |
| SEC-2 | Secret management, monitoring, incident response, backups | P0 | DEV + SEC | 15 Feb 2027 | Secrets kept in Render env vars; rest open | Partly verified | Runbook and restore test |

## D. Sign-up control

**Current state (29 Dec 2026): new registrations are PAUSED** (`VITE_SIGNUPS_ENABLED=false`) pending the legal items below, in line with the review's "production onboarding: HOLD". Existing accounts can still sign in. To reopen, set it to `true` and redeploy.

New registrations can be closed by setting `VITE_SIGNUPS_ENABLED=false` in `.env.production` and redeploying. This is an app-level switch only. To also block sign-ups in Firebase itself, use Firebase Console > Authentication > Settings > User actions (if available on the project's plan).

## E. Company details used on the legal pages

- Contact: info@applettek.com, +1 (847) 722-4913 (applettek.com contact section).
- Postal address: as supplied by management (PV3M+X68, Welshpool, United Kingdom; operations also in Hyderabad, India).
- Not used: other items on the applettek.com contact header (a Gmail address, a "+125" number) look like website-template leftovers.
- applettek.com privacy policy is the unedited WordPress template and does not describe Veylora; Veylora has its own draft.
- Decisions received from management (29 Dec 2026): Grievance Officer = Ramakrishna Atmakuri, hr@applettek.com (email written as hr@appettek.com in the message; treated as a typo because the company website uses applettek.com); governing law = Texas (Texas-based S corporation); refunds = not refundable once paid; entity name = Applettek.
- 30-day data deletion approved by the developer on 1 Jan 2027 (wording finalised).
- Still open (cannot be closed by development): exact registered entity name with suffix (for example Inc. or LLC), and **legal counsel review** of Terms and Privacy (pages stay marked as drafts until then).

### Items that need outside parties (not closable by the developer)

| Item | Who must do it | Evidence to close |
|---|---|---|
| 01 Trademark clearance and final name | MGMT + trademark attorney | Search report, approved name |
| 04/05 Legal review of Terms and Privacy | LEGAL counsel | Signed-off text, then remove the draft banner |
| 07 Market data licence | MGMT + data vendor | Signed licence before enabling live prices |
| 08 SEC and Texas classification | LEGAL counsel | Written opinion |
| 10 Penetration test | External security firm | Test report and fixes |
| 11 Paid plans go-live | MGMT (after 04, 05, 07, 08, 10) | Written approval, live Razorpay KYC, live keys, `LIVE_PAYMENTS_ENABLED=true` |
- UK GDPR applies only if Veylora serves UK users (supported regions: India, US). LEGAL to confirm.

## G. Payment provider and sign-ups (decisions, 1 Jan 2027)

- Payments: Razorpay only (India in INR; US in USD once international payments are enabled on the Razorpay account). Stripe is not used; its code stays dormant.
- New sign-ups stay paused (`VITE_SIGNUPS_ENABLED=false`).
- Not changed by the rename: web address (veylora-stocks.web.app), Firebase project name, backend service name. Firebase sign-in emails still show the Firebase project name; change it in Firebase Console > Authentication > Templates.

## F. Release decision (as stated in the review; unchanged by this work)

Public demo without new account collection: conditional GO · Production onboarding: HOLD · Paid subscriptions: NO-GO · Live market data: NO-GO · AI recommendations: HOLD.
