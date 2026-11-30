# KOTO Firestore Security Specification

## 1. Data Invariants
1. A non-admin user can never create or update their `users/{userId}` document with `role == 'admin'` or `status == 'active'`.
2. Every newly registered user (including the bootstrapped admin `trung.persie96@gmail.com`) must start with `completedLessonsCount == 0` and zero initial progress.
3. User PII (`email`, `photoURL`) resides exclusively under `/users/{userId}/private/info` and can only be read by the document owner or an active Admin.
4. Only `active` owners (or Admins) may persist learning progress updates under `/users/{userId}/progress/main`, SM-2 flashcards under `/users/{userId}/srsCards/{cardId}`, or exam history under `/users/{userId}/examAttempts/{attemptId}`.
5. Every subcollection document (`srsCards`, `examAttempts`) must have `id == pathId` and `uid == userId`, bounded SM-2 numeric ranges (`easeFactor` in `[1.3, 3.0]`, `intervalDays` in `[0, 36500]`), and strict `hasOnly` field sets.
6. Only active Admins may list all users, alter another user's `role`/`status`, or read/write `/adminConfig/{docId}`.
7. All server timestamps (`createdAt`, `updatedAt`, `lastLoginAt`) on Firestore writes must match `request.time`.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Self-escalation on signup (`role: "admin"`, `status: "active"` from non-admin email) -> DENIED.
2. Self-approval on update (`status: "active"` by `student` user) -> DENIED.
3. Unverified email claim (`email_verified: false` claiming admin email) -> DENIED.
4. Cross-user read of `/users/otherUid/private/info`, `/srsCards`, or `/examAttempts` by student -> DENIED.
5. Cross-user write to `/users/otherUid/progress/main` or `/srsCards/{id}` by student -> DENIED.
6. Suspended user attempting to update `/users/selfUid/progress/main` or create an `srsCards` doc -> DENIED.
7. Pending user attempting to write `/users/selfUid/progress/main` or `examAttempts` -> DENIED.
8. Shadow field injection (`extraAdminFlag: true`) on `users/{userId}`, `progress/main`, `srsCards/{cardId}`, or `examAttempts/{attemptId}` -> DENIED via `hasOnly`.
9. Oversized ID or string (`displayName` > 120 chars, `front` > 240 chars, or invalid path ID) -> DENIED.
10. Client-forged timestamp (`updatedAt: "1999-01-01"` or `createdAt` forged on `examAttempts`) -> DENIED via `request.time`.
11. Unbounded array/map or out-of-range SM-2 injection (`completedLessons` > 50, `missedQuestionIds` > 100, `easeFactor: 99`) -> DENIED.
12. Student attempting to read/write `/adminConfig/sheets` -> DENIED.
