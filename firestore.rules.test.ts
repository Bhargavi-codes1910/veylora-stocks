/**
 * Phase 0: Dirty Dozen Adversarial Security Test Specification for Veylora Firestore Rules.
 * Run against Firebase Emulator Suite when testing locally with @firebase/rules-unit-testing.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: {
    uid: string;
    email: string;
    email_verified: boolean;
    role: 'USER' | 'SUPPORT' | 'ADMIN';
  };
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const dirtyDozenPayloads: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Self-Assigned Admin Role on Create',
    collectionPath: 'users/user_1',
    operation: 'create',
    actor: { uid: 'user_1', email: 'u1@example.com', email_verified: true, role: 'USER' },
    payload: {
      uid: 'user_1',
      displayName: 'Mallory',
      country: 'US',
      currency: 'USD',
      timezone: 'America/New_York',
      role: 'ADMIN',
      subscriptionTier: 'FREE_PREVIEW',
      subscriptionStatus: 'ACTIVE_PREVIEW',
      mfaStatus: 'RECOMMENDED',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Self-Upgrade Subscription Tier',
    collectionPath: 'users/user_1',
    operation: 'update',
    actor: { uid: 'user_1', email: 'u1@example.com', email_verified: true, role: 'USER' },
    payload: { subscriptionTier: 'INSTITUTIONAL', subscriptionStatus: 'ACTIVE' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified Email Admin Spoof',
    collectionPath: 'paymentsConfig/zelle',
    operation: 'update',
    actor: { uid: 'spoof_uid', email: 'bhargavib1910@gmail.com', email_verified: false, role: 'USER' },
    payload: { enabled: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-Tenant PII Read',
    collectionPath: 'users/victim_uid/private/profile',
    operation: 'get',
    actor: { uid: 'user_1', email: 'u1@example.com', email_verified: true, role: 'USER' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Blanket User List Scrape',
    collectionPath: 'users',
    operation: 'list',
    actor: { uid: 'user_1', email: 'u1@example.com', email_verified: true, role: 'USER' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow Ghost Field Injection',
    collectionPath: 'users/user_1',
    operation: 'create',
    actor: { uid: 'user_1', email: 'u1@example.com', email_verified: true, role: 'USER' },
    payload: {
      uid: 'user_1',
      displayName: 'Alice',
      country: 'IN',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      role: 'USER',
      subscriptionTier: 'FREE_PREVIEW',
      subscriptionStatus: 'ACTIVE_PREVIEW',
      mfaStatus: 'RECOMMENDED',
      isSuperAdmin: true,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Path ID Poisoning',
    collectionPath: `manualPaymentRequests/${'A'.repeat(250)}`,
    operation: 'create',
    actor: { uid: 'user_1', email: 'u1@example.com', email_verified: true, role: 'USER' },
    payload: { uid: 'user_1', status: 'PENDING_ADMIN_VERIFICATION' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Zelle Config Tampering by Non-Admin',
    collectionPath: 'paymentsConfig/zelle',
    operation: 'update',
    actor: { uid: 'support_1', email: 's1@example.com', email_verified: true, role: 'SUPPORT' },
    payload: { enabled: true, zelleHandle: 'attacker@example.com' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Hidden Zelle Identifier Read When Disabled',
    collectionPath: 'paymentsConfig/zelle',
    operation: 'get',
    actor: { uid: 'user_1', email: 'u1@example.com', email_verified: true, role: 'USER' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Self-Verified Zelle Payment Request',
    collectionPath: 'manualPaymentRequests/req_001',
    operation: 'create',
    actor: { uid: 'user_1', email: 'u1@example.com', email_verified: true, role: 'USER' },
    payload: {
      uid: 'user_1',
      country: 'US',
      currency: 'USD',
      planId: 'PRO',
      amountUsd: 49,
      transferReference: 'ZELLE9988',
      status: 'VERIFIED',
      reviewerNotes: '',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Client Timestamp Forgery on Audit Log',
    collectionPath: 'auditLogs/log_001',
    operation: 'create',
    actor: { uid: 'user_1', email: 'u1@example.com', email_verified: true, role: 'USER' },
    payload: {
      actorUid: 'user_1',
      action: 'LOGIN',
      resource: 'auth/session',
      country: 'US',
      outcome: 'SUCCESS',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Audit Log Deletion Attempt',
    collectionPath: 'auditLogs/log_001',
    operation: 'delete',
    actor: { uid: 'admin_1', email: 'bhargavib1910@gmail.com', email_verified: true, role: 'ADMIN' },
    expectedResult: 'PERMISSION_DENIED',
  },
];
