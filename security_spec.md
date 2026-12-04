# Security Specification — FEST CASINO NIGHT

## 1. Data Invariants

1. **Identity & PII Isolation**: `users/{uid}` contains `email` (PII) and is strictly readable only by the owner (`request.auth.uid == uid`) or a verified Admin. Public rankings and homepage stats read `leaderboard/{uid}`, which contains zero PII.
2. **One-Time Starting Bonus**: New player registration sets `chips: 1000`, `role: 'player'`, `status: 'active'`, `wins: 0`, `losses: 0`, `gamesPlayed: 0`, `totalWon: 0`, `totalLost: 0` and creates deterministic transaction `transactions/starting_{uid}` atomically. Duplicate claims are rejected by Firestore `create` semantics.
3. **Immutable Ledgers**: `games`, `transactions`, and `adminLogs` can never be updated or deleted by players.
4. **Banned Account Lockout**: Players with `status == 'banned'` are blocked from settling games or joining tables.
5. **Table Capacity Integrity**: Joining a table atomically creates `tablePlayers/{tableId}_{uid}` and increments `tables/{tableId}.currentPlayers`, strictly constrained to `currentPlayers <= maxPlayers` and `enabled == true`.
6. **Privilege Escalation Prevention**: Players cannot set `role: 'admin'`, cannot assign `ADMIN_ADJUSTMENT` transactions, and cannot modify another player's profile or wallet.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Self-Admin Registration**: `POST /users/{uid}` with `{ role: 'admin', chips: 1000 }` -> `PERMISSION_DENIED`.
2. **Inflated Starting Chips**: `POST /users/{uid}` with `{ role: 'player', chips: 999999 }` -> `PERMISSION_DENIED`.
3. **Duplicate Starting Bonus**: `POST /transactions/starting_{uid}` when document already exists -> `PERMISSION_DENIED`.
4. **Shadow Ghost Field Injection**: `PATCH /users/{uid}` with `{ name: 'Hacker', isVerified: true }` -> `PERMISSION_DENIED`.
5. **Email Spoofed Admin Read**: `GET /adminLogs/{id}` with `email: 'dhruvanaik180607@gmail.com'` and `email_verified: false` -> `PERMISSION_DENIED`.
6. **Cross-User PII Read**: `GET /users/{otherUid}` as another signed-in player -> `PERMISSION_DENIED`.
7. **Unscoped List Scrape on Users**: `LIST /users` as non-admin player -> `PERMISSION_DENIED`.
8. **Client-Forged Admin Adjustment**: `POST /transactions/{txId}` with `{ type: 'ADMIN_ADJUSTMENT', amount: 50000 }` as normal player -> `PERMISSION_DENIED`.
9. **Immutable Transaction Tamper**: `PATCH /transactions/{txId}` modifying `amount` -> `PERMISSION_DENIED`.
10. **Terminal GameSession Mutation**: `PATCH /gameSessions/{id}` when `existing().status == 'COMPLETED'` -> `PERMISSION_DENIED`.
11. **Oversized ID Poisoning**: `POST /games/{1500_char_string}` -> `PERMISSION_DENIED`.
12. **Table Over-Capacity Join**: `POST /tablePlayers/{tableId}_{uid}` when `tables/{tableId}.currentPlayers >= maxPlayers` -> `PERMISSION_DENIED`.
