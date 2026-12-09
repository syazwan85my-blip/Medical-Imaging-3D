# Security Specification & Hardened Rules Audit

## 1. Data Invariants
1. Every document ID (`recordId`, `batchId`, `adminId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
2. Only authenticated users with verified emails (`request.auth != null && request.auth.token.email_verified == true`) may read or write Firestore documents.
3. Only the bootstrapped instructor (`syazwan85my@gmail.com` with `email_verified == true`) or a user listed in `/admins/{uid}` is recognized as `isAdmin()`.
4. `studentRecords` documents must strictly match the `StudentRecord` blueprint keys, numeric bounds (`quizScore` 0..100, `totalQuestions` 1..100, `correctAnswers` 0..100), string lengths (`studentName` 1..120, `studentId` <= 40), and enums (`modalityId`, `source`).
5. On `studentRecords` create, `ownerUid` must equal `request.auth.uid`, and `createdAt` and `updatedAt` must equal `request.time`.
6. On `studentRecords` update, `ownerUid` and `createdAt` are immutable, `updatedAt` must equal `request.time`, and updates are restricted to explicit action keys (`quizScore`, `totalQuestions`, `correctAnswers`, `source`, `importBatchName`, `studentId`, `studentName`, `updatedAt`) by either `isAdmin()` or the document's `ownerUid`.
7. `allow list` on `studentRecords` is restricted to `isAdmin() || existing().ownerUid == request.auth.uid` — no blanket `isSignedIn()` reads.
8. `importBatches` are readable, listable, creatable, and deletable strictly by `isAdmin()`.

## 2. Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/list on `/studentRecords` (`request.auth == null`).
2. Unverified email write (`request.auth.token.email_verified == false`, even with admin email).
3. Shadow field injection on create (`extraField: "hack"` or `isAdmin: true`).
4. Oversized `studentName` string (> 120 chars) or oversized `recordId` (> 128 chars).
5. Out-of-bounds `quizScore` (`-5` or `150` or string `"100"`).
6. Invalid `modalityId` enum (e.g., `"ultrasound_hack"`).
7. Identity spoofing (`ownerUid` set to another user's UID by a non-admin).
8. Forged client timestamp (`createdAt` or `updatedAt` not equal to `request.time`).
9. Non-admin trying to list all `/studentRecords` without `ownerUid == request.auth.uid`.
10. Non-admin trying to update or delete another student's `studentRecords` doc.
11. Mutating immutable `ownerUid` or `createdAt` during an update.
12. Non-admin creating or reading `/importBatches` or writing to `/admins/{uid}`.
