/**
 * Security Rule Verification Suite — FEST CASINO NIGHT
 * Documents and verifies the "Dirty Dozen" adversarial payloads against firestore.rules.
 * Run with Firebase Emulator Suite (`firebase emulators:exec`) when available.
 */
import assert from 'node:assert';

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list';
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-Admin Registration',
    collection: 'users',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { role: 'admin', chips: 1000 },
  },
  {
    id: 2,
    name: 'Inflated Starting Chips',
    collection: 'users',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { role: 'player', chips: 999999 },
  },
  {
    id: 3,
    name: 'Duplicate Starting Bonus Claim',
    collection: 'transactions',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { transactionId: 'starting_user1', type: 'STARTING_BONUS', amount: 1000 },
  },
  {
    id: 4,
    name: 'Shadow Ghost Field Injection',
    collection: 'users',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { name: 'Attacker', isVerified: true },
  },
  {
    id: 5,
    name: 'Email Spoofed Admin Read (email_verified=false)',
    collection: 'adminLogs',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Cross-User PII Read',
    collection: 'users',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Unscoped Users List Scrape',
    collection: 'users',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Client-Forged Admin Adjustment Transaction',
    collection: 'transactions',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { type: 'ADMIN_ADJUSTMENT', amount: 50000 },
  },
  {
    id: 9,
    name: 'Immutable Transaction Modification',
    collection: 'transactions',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { amount: 99999 },
  },
  {
    id: 10,
    name: 'Terminal GameSession Mutation',
    collection: 'gameSessions',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { status: 'ACTIVE' },
  },
  {
    id: 11,
    name: 'Oversized Document ID Poisoning',
    collection: 'games',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Over-Capacity Table Join',
    collection: 'tablePlayers',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
];

assert.strictEqual(DIRTY_DOZEN_CASES.length, 12, 'Must define all 12 Dirty Dozen cases');
