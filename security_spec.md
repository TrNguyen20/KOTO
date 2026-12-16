# KOTO Security & Zero-Billing Governance Specification (Supreme Policy)

## 0. Free-Tier & Zero-Billing Governance Policy (Quy tắc Mặc định Không Billing)
1. **Default = NO BILLING (Mặc định là Không Billing / Spark Free Plan Only):**
   - KOTO operates strictly on the **Firebase Spark Plan (Free Tier)** with **zero Cloud Billing / Blaze Plan / Identity Platform** dependencies.
   - All billing-gated Firebase products and SDK flows — including **SMS Multi-Factor Authentication (MFA)**, **Phone Auth (SMS OTP)**, paid Cloud Functions, or server-managed paid API billing — are **strictly prohibited by default** and must NOT exist in application code, security rules, or build/publish pipelines.
   - Permitted Free-Tier Authentication Providers only: **Google Sign-In**, **Email/Password** (with mandatory email verification), and **Local-First Anonymous Guest Trial** (client-only offline storage with zero Firestore writes until upgraded).
2. **Mandatory Developer Confirmation Before Any Billing Code (Bắt buộc hỏi lại Dev `Có / Không`):**
   - Whenever any requested feature, SDK integration, Firebase product, or infrastructure change requires enabling Cloud Billing, upgrading to **Blaze Plan**, activating **Identity Platform**, or incurring usage-based charges:
     - **STOP immediately.** Never auto-implement or auto-execute billing-dependent code.
     - **Explicitly ask the developer (`dev`) to confirm `Có / Không` (`Yes / No`)** in plain language, detailing what incurs billing and confirming whether they intentionally want to proceed.
     - Remain strictly in **No-Billing / Spark Free Tier** mode unless explicit `Có / Yes` confirmation is granted by the developer.

## 1. Data Invariants
1. A non-admin user can never create or update their `users/{userId}` document with `role == 'admin'` or `status == 'active'`.
2. Every newly registered user (including the bootstrapped admin `trung.persie96@gmail.com`) must start with `completedLessonsCount == 0` and zero initial progress.
3. User PII (`email`, `authProvider`, `photoURL`) resides exclusively under `/users/{userId}/private/info` and can only be read by the document owner or an active Admin.
4. Only `active` owners (or Admins) may persist learning progress updates under `/users/{userId}/progress/main`, SM-2 flashcards under `/users/{userId}/srsCards/{cardId}`, or exam history under `/users/{userId}/examAttempts/{attemptId}`.
5. Every subcollection document (`srsCards`, `examAttempts`) must have `id == pathId` and `uid == userId`, bounded SM-2 numeric ranges (`easeFactor` in `[1.3, 3.0]`, `intervalDays` in `[0, 36500]`), and strict `hasOnly` field sets.
6. Only active Admins with a verified email (`email_verified == true`) may list all users, alter another user's `role`/`status`, or read/write `/adminConfig/{docId}`. Unverified and anonymous accounts can never access Firestore or hold admin privileges.
7. Anonymous (`sign_in_provider == 'anonymous'`) accounts are strictly local-first at client and are denied all reads/writes in Firestore until linked to a verified Google or Email/Password identity.
8. All server timestamps (`createdAt`, `updatedAt`, `lastLoginAt`) on Firestore writes must match `request.time`.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Self-escalation on signup (`role: "admin"`, `status: "active"` from non-admin email) -> DENIED.
2. Self-approval on update (`status: "active"` by `student` user) -> DENIED.
3. Unverified email claim (`email_verified: false` claiming admin email or standard email/password unverified account) -> DENIED.
4. Anonymous (`sign_in_provider: "anonymous"`) read/write attempt on `/users/{uid}` or `/curriculumOverrides` -> DENIED.
5. Cross-user read of `/users/otherUid/private/info`, `/srsCards`, or `/examAttempts` by student -> DENIED.
6. Cross-user write to `/users/otherUid/progress/main` or `/srsCards/{id}` by student -> DENIED.
7. Suspended user attempting to update `/users/selfUid/progress/main` or create an `srsCards` doc -> DENIED.
8. Pending user attempting to write `/users/selfUid/progress/main` or `examAttempts` -> DENIED.
9. Shadow field injection (`extraAdminFlag: true`, or unauthorized PII field `phoneNumber`) on `users/{userId}`, `private/info`, `progress/main`, `srsCards/{cardId}`, or `examAttempts/{attemptId}` -> DENIED via `hasOnly`.
10. Oversized ID or string (`displayName` > 120 chars, `email` > 180 chars, `front` > 240 chars, or invalid path ID) -> DENIED.
11. Client-forged timestamp (`updatedAt: "1999-01-01"` or `createdAt` forged on `examAttempts`) -> DENIED via `request.time`.
12. Empty or malformed contact PII (`email: ""` or length < 3) on `private/info` -> DENIED.
