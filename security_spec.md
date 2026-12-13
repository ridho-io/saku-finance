# Saku Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. Every document in `/users/{userId}` and its subcollections belongs exclusively to `userId == request.auth.uid` with `request.auth.token.email_verified == true`.
2. PII (`email`) is isolated exclusively in `/users/{userId}/private/profile` and never stored on `/users/{userId}` or listable collections.
3. All document IDs (`userId`, `walletId`, `txId`, `itemId`, `goalId`, `debtId`, `assetId`, `shortcutId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
4. Subcollection records require the parent `/users/{userId}` document to exist (`existsAfter(...)` on create, `exists(...)` on update/delete/get) to enforce the Master Gate.
5. Every `create` and `update` enforces `createdAt == request.time` (immutable thereafter) and `updatedAt == request.time`, strict `keys().hasAll()` + `keys().hasOnly()`, and action-based `affectedKeys().hasOnly(...)` on update.
6. Every list query (`allow list`) validates `userId == request.auth.uid && resource.data.ownerId == request.auth.uid` on the rules side.
7. Arrays (`pinnedBadges <= 3`, `historyDates <= 24`) are strictly size-bounded and element-type-checked.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read**: `get /users/uid1/wallets/bca` with `auth == null`.
2. **Unverified Email Write**: `create /users/uid1` with `auth.token.email_verified == false`.
3. **Cross-Tenant Ownership Spoof**: `create /users/uid1/transactions/tx1` with `auth.uid == "uid2"`.
4. **OwnerId Hijack**: `create /users/uid1/wallets/w1` as `uid1` with `data.ownerId == "uid2"`.
5. **Shadow Ghost Field**: `create /users/uid1/goals/g1` with extra field `isAdmin: true`.
6. **Path ID Poisoning**: `create /users/uid1/transactions/../../admin` or 200-char ID string.
7. **Timestamp Forgery**: `create /users/uid1/assets/a1` with client-supplied `createdAt: "2020-01-01"` instead of `request.time`.
8. **Immutable Field Mutation**: `update /users/uid1/wallets/w1` changing `ownerId` or `createdAt`.
9. **Type / Boundary Poisoning**: `create /users/uid1/transactions/tx1` with `amount: "999"` (string) or `title` > 140 chars.
10. **Unbounded Array Injection**: `update /users/uid1` with `pinnedBadges` containing 10 elements or integer element.
11. **PII Cross-Read**: `get /users/uid1/private/profile` by authenticated `uid2`.
12. **Blanket List Scraping**: `list /users/uid1/transactions` by authenticated `uid2` or without matching `ownerId`.
