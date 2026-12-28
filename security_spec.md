# AMC MasterFLO — Firestore Security Specification

## 1. Data Invariants
1. **Strict Owner Isolation**: Every `/users/{userId}` document (which contains `email` PII and study progress) is readable, writable, and deletable **only** by the authenticated owner whose `request.auth.uid == userId`. No blanket `isSignedIn()` reads or collection `list` queries are permitted on `/users`.
2. **Email Verification Gate**: All writes (`create`, `update`, `delete`) require `request.auth.token.email_verified == true`.
3. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` cannot be modified after creation. `createdAt` must equal `request.time` on `create`, and `updatedAt` must equal `request.time` on both `create` and `update`.
4. **Master Gate Subcollection**: Documents in `/users/{userId}/generatedQuestions/{questionId}` require the parent `/users/{userId}` document to exist with `ownerId == request.auth.uid` on single-document `get`, `create`, and `delete`. Generated questions are immutable (no `update`).
5. **Bounded Payloads & Strict Allowlists**: Every string and array enforces explicit `.size()` ceilings matching `firebase-blueprint.json` verbatim. Shadow/unknown keys are rejected via `hasAll` + `hasOnly` on create and `diff().affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Cross-user PII Read**: User B executes `get /users/userA`.
2. **Collection Scrape**: User B executes `list /users`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts `create /users/{uid}`.
4. **Identity Spoofing on Create**: User A creates `/users/userA` with `ownerId: "userB"`.
5. **Shadow Field Injection on Create**: User A creates `/users/userA` including `{ isAdmin: true }`.
6. **Shadow Field Injection on Update**: User A updates `/users/userA` including `{ role: "admin" }`.
7. **Owner Reassignment on Update**: User A updates `/users/userA` changing `ownerId` to `"userB"`.
8. **Timestamp Forgery**: User A creates `/users/userA` with client-forged `createdAt` in the past/future instead of `request.time`.
9. **ID Poisoning**: User A writes `/users/userA/generatedQuestions/` with a 1.5KB junk document ID containing invalid characters.
10. **Value Poisoning**: User A updates `/users/userA` with `xp: -500` or `xp: "lots"` or `email` > 254 chars.
11. **Oversized Array Attack**: User A writes `flaggedIds` with 500 elements (exceeds cap of 200) or `completedDays` with 10 elements (exceeds cap of 7).
12. **Orphaned / Cross-user Subcollection Write & Tamper**: User B attempts `create` or `list` on `/users/userA/generatedQuestions`, or User A attempts `update` on an immutable generated question.
