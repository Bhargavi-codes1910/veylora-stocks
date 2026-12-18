# Veylora Security Specification & Payload-First TDD

## 1. Data Invariants

1. **Ownership & Isolation**: A customer can only read or modify their own `users/{userId}` and `users/{userId}/private/profile` documents, and only when `request.auth.token.email_verified == true`.
2. **Privilege Escalation Prevention**: On creation of `users/{userId}`, `role` MUST equal `'USER'`, `subscriptionTier` MUST equal `'FREE_PREVIEW'`, and `subscriptionStatus` MUST equal `'ACTIVE_PREVIEW'`. Only a verified `ADMIN` can change `role`, `subscriptionTier`, or `subscriptionStatus`.
3. **PII Isolation**: Email addresses are stored exclusively in `users/{userId}/private/profile`, readable only by the owner (`isOwner(userId)`) or a verified `ADMIN`. Support staff (`SUPPORT`) can read `users/{userId}` preferences/status without accessing private email docs unless granted Admin rights.
4. **Zelle Configuration Secrecy**: `paymentsConfig/zelle` is unreadable by standard users while `enabled == false`. Only a verified `ADMIN` can read or update `paymentsConfig/zelle`.
5. **Payment Verification Integrity**: Customers creating a `manualPaymentRequests/{requestId}` document MUST set `status == 'PENDING_ADMIN_VERIFICATION'` and `reviewerNotes == ''`. Users CANNOT approve or reject their own payments, nor mutate terminal states (`VERIFIED`, `REJECTED`).
6. **Immutability & Temporal Integrity**: `uid`, `createdAt`, `acceptedTermsAt`, and `actorUid` are immutable after creation; `createdAt` and `updatedAt` MUST equal `request.time`.
7. **Append-Only Audit Trail**: `auditLogs/{logId}` documents cannot be updated or deleted by any client.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Self-Assigned Admin Role on Create**: `{ uid: "attacker", role: "ADMIN", ... }` -> `PERMISSION_DENIED`
2. **Self-Upgrade Subscription Tier**: Update `users/attacker` `{ subscriptionTier: "INSTITUTIONAL" }` -> `PERMISSION_DENIED`
3. **Unverified Email Spoof**: Signed-in user with `email: "bhargavib1910@gmail.com"`, `email_verified: false` attempting admin write -> `PERMISSION_DENIED`
4. **Cross-Tenant PII Read**: User A attempting `get(/users/userB/private/profile)` -> `PERMISSION_DENIED`
5. **Blanket User List Scrape**: Standard `USER` attempting `list(/users)` -> `PERMISSION_DENIED`
6. **Shadow Ghost Field Injection**: Creating `users/userA` with extra `{ isSuperAdmin: true }` -> `PERMISSION_DENIED`
7. **Path ID Poisoning**: Creating document with 2KB invalid characters in `{requestId}` -> `PERMISSION_DENIED`
8. **Zelle Config Tampering**: Standard `USER` or `SUPPORT` writing `paymentsConfig/zelle` -> `PERMISSION_DENIED`
9. **Hidden Zelle Identifier Read**: Standard `USER` reading `paymentsConfig/zelle` while `enabled == false` -> `PERMISSION_DENIED`
10. **Self-Verified Zelle Payment**: User creating `manualPaymentRequests/req1` with `status: "VERIFIED"` -> `PERMISSION_DENIED`
11. **Client Timestamp Forgery**: Creating `auditLogs/log1` with backdated `createdAt` (`!= request.time`) -> `PERMISSION_DENIED`
12. **Audit Log Tampering**: User or Admin attempting `update` or `delete` on `auditLogs/log1` -> `PERMISSION_DENIED`
