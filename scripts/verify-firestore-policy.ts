import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

function readFile(relPath: string): string {
  return fs.readFileSync(path.join(root, relPath), 'utf8');
}

function runChecks(): void {
  const rules = readFile('firestore.rules');
  const blueprintRaw = readFile('firebase-blueprint.json');
  const blueprint = JSON.parse(blueprintRaw) as {
    entities?: Record<string, { properties?: Record<string, unknown> }>;
    firestore?: Record<string, unknown>;
  };
  const service = readFile('lib/firestore-service.ts');
  const context = readFile('context/KotoContext.tsx');
  const adminView = readFile('components/views/AdminSheetsView.tsx');
  const emuTests = readFile('tests/firestore.rules.test.ts');

  const checks: { name: string; ok: boolean; detail: string }[] = [];
  const check = (name: string, ok: boolean, detail: string) => {
    checks.push({ name, ok, detail });
  };

  // 1. Rules baseline invariants
  check(
    'Global default-deny rule exists',
    /match \/\{document=\*\*\}[\s\S]*?allow read, write:\s*if false;/.test(rules),
    'Must deny all unmatched paths explicitly.'
  );
  check(
    'Email verification enforced in isSignedIn()',
    /function isVerifiedEmailUser\(\)[\s\S]*?request\.auth\.token\.email_verified == true/.test(rules) &&
      /function isSignedIn\(\)[\s\S]*?isVerifiedEmailUser\(\)/.test(rules),
    'Unverified emails must never pass isSignedIn().'
  );
  check(
    'Pending students kept under manual approval on user create',
    /!isBootstrapAdmin\(\) && incoming\(\)\.role == 'student' && incoming\(\)\.status == 'pending'/.test(
      rules
    ),
    'New non-bootstrap users must start as student + pending.'
  );
  check(
    'Suspended users locked out of updating root user doc',
    /existing\(\)\.status == 'pending'[\s\S]*?affectedKeys\(\)\.hasOnly\(\[\s*'displayName',\s*'lastLoginAt',\s*'updatedAt'\s*\]\)/.test(
      rules
    ),
    'Non-active non-admin owners can only update displayName/lastLoginAt while pending.'
  );

  // 2. Subcollections & overrides gated by active status
  for (const subcol of [
    'private/{docId}',
    'progress/{docId}',
    'srsCards/{cardId}',
    'examAttempts/{attemptId}',
    'senseiSessions/{sessionId}',
    'writingSubmissions/{submissionId}',
  ]) {
    const escaped = subcol.replace(/[{}]/g, '\\$&');
    const blockMatch = rules.match(
      new RegExp(`match /users/\\{userId\\}/${escaped}[\\s\\S]*?\\n\\s{4}\\}`)
    );
    const block = blockMatch?.[0] ?? '';
    check(
      `Subcollection ${subcol} get restricted to isActiveOwner || isAdmin`,
      /allow get:[\s\S]*?\(isActiveOwner\(userId\) \|\| isAdmin\(\)\)/.test(block),
      `${subcol} get must block pending/suspended accounts.`
    );
  }

  check(
    'curriculumOverrides read restricted to active users without unqueried resource.data.id filter on list',
    /match \/curriculumOverrides\/\{docId\}[\s\S]*?allow get:[\s\S]*?\(isActiveSignedIn\(\) \|\| isAdmin\(\)\)[\s\S]*?allow list:\s*if\s*isActiveSignedIn\(\) \|\| isAdmin\(\);/.test(
      rules
    ),
    'curriculumOverrides get/list must allow isActiveSignedIn() || isAdmin() without blocking unbounded limit(5) queries.'
  );

  // 3. N5-N1 Overrides & Progress Bounds
  check(
    'N5-N1 override document IDs supported in rules',
    /n5_custom.*n4_custom.*n3_custom.*n2_custom.*n1_custom/.test(rules) &&
      rules.includes('customVocab.size() <= 500') &&
      rules.includes('customDrills.size() <= 500'),
    'firestore.rules must partition overrides across n5_custom..n1_custom up to 500 each.'
  );
  check(
    'Progress bounds enforce weeklyMinutes[0..6] (0..1440), lessonDraft <= 120, srsQueue <= 50, and 102 lessons',
    rules.includes('isValidWeeklyDay(data.weeklyMinutes[6])') &&
      rules.includes('data.lessonDraft.keys().size() <= 120') &&
      rules.includes('data.srsQueue.size() <= 50') &&
      rules.includes('data.activeLessonNumber <= 102'),
    'firestore.rules progress schema limits must match hardened bounds.'
  );

  // 4. Self-delete & bootstrap protection
  check(
    'users/{userId} delete allows non-bootstrap owner self-delete & protects admin self',
    /allow delete: if isValidId\(userId\) && \(\s*\(isOwner\(userId\) && !isBootstrapAdmin\(\)\) \|\|\s*\(isAdmin\(\) && existing\(\)\.uid != request\.auth\.uid\)\s*\)/.test(
      rules
    ),
    'Self-delete must allow non-bootstrap owners while preventing self/bootstrap admin lockout.'
  );

  // 5. Blueprint alignment
  const bpOverrideEnum =
    (blueprint.entities?.CurriculumOverrides?.properties?.id as { enum?: string[] } | undefined)
      ?.enum ?? [];
  check(
    'firebase-blueprint.json includes n5_custom..n1_custom',
    ['n5_custom', 'n4_custom', 'n3_custom', 'n2_custom', 'n1_custom'].every((id) =>
      bpOverrideEnum.includes(id)
    ),
    'Blueprint CurriculumOverrides.id enum must match firestore.rules.'
  );

  // 6. Zero-billing & offline safety checks in app code
  check(
    'firestore-service.ts avoids wasted reads for non-active users and paginates Admin',
    service.includes("if (account.status !== 'active')") &&
      service.includes('export async function fetchAdminUsersPage') &&
      service.includes('export async function deleteUserAccountData') &&
      service.includes('skipUserSummaryUpdate'),
    'firestore-service.ts must contain zero-billing safeguards and self-delete cleanup.'
  );
  check(
    'KotoContext.tsx gates hydration on account.status === active and blocks fake active offline fallback on permission errors',
    context.includes("if (account.status !== 'active')") &&
      context.includes('isPermissionOrAuthError') &&
      context.includes('OVERRIDES_TTL_MS') &&
      context.includes('600_000') &&
      context.includes('deleteMyAccount'),
    'KotoContext.tsx must gate subcollections, cache overrides, debounce/dedupe saves, and expose deleteMyAccount.'
  );
  check(
    'AdminSheetsView.tsx uses paginated fetchAdminUsersPage instead of eager full scan',
    adminView.includes('fetchAdminUsersPage({') && adminView.includes('pageSize: 20'),
    'AdminSheetsView must default to 20-user pagination.'
  );

  // 7. Emulator suite completeness
  check(
    'Emulator test suite covers Dirty Dozen cases & valid lifecycle',
    emuTests.includes('spoof_admin') &&
      emuTests.includes('pending_u') &&
      emuTests.includes('susp_u') &&
      emuTests.includes('curriculumOverrides/n2_custom') &&
      emuTests.includes('examAttempts/ex_1') &&
      emuTests.includes("studentDb.doc('users/student_1').delete()") &&
      emuTests.includes('unverified_u1') &&
      emuTests.includes('anon_u1'),
    'tests/firestore.rules.test.ts must cover spoof admin, pending/suspended lockouts, N2/N1 overrides, immutable exam attempts, unverified isolation, anonymous isolation, and self-delete.'
  );

  // 8. Supreme Governance & Zero-Billing Free-Tier Policy
  const securitySpec = readFile('security_spec.md');
  check(
    'Supreme security_spec.md enforces Default No Billing and mandatory dev confirmation (Có / Không)',
    securitySpec.includes('NO BILLING') &&
      securitySpec.includes('Spark Plan') &&
      securitySpec.includes('Có / Không') &&
      securitySpec.includes('Yes / No'),
    'security_spec.md must enforce default-no-billing and explicit dev confirmation before any billing code.'
  );

  check(
    'Strict Free-Tier auth rules lock Firestore and Admin to verified email without Phone Auth',
    !rules.includes('isPhoneAuthUser') &&
      !rules.includes("'phoneNumber'") &&
      /function isSignedIn\(\)[\s\S]*?isVerifiedEmailUser\(\)/.test(rules) &&
      rules.includes("'authProvider'"),
    'firestore.rules must enforce email_verified == true and forbid Phone Auth / phoneNumber PII.'
  );

  const bannedBillingPatterns = [
    /\bmultiFactor\b/,
    /\bgetMultiFactorResolver\b/,
    /\bPhoneMultiFactorGenerator\b/,
    /\bsignInWithPhoneNumber\b/,
    /\blinkWithPhoneNumber\b/,
    /\breauthenticateWithPhoneNumber\b/,
    /\bPhoneAuthProvider\b/,
    /\bRecaptchaVerifier\b/,
    /auth\/billing-not-enabled/,
    /Identity Platform/i,
    /Blaze Plan/i,
  ];
  const sourceDirs = ['app', 'components', 'context', 'lib'];
  const billingViolations: string[] = [];

  function walkSourceFiles(dirRel: string) {
    const absDir = path.join(root, dirRel);
    if (!fs.existsSync(absDir)) return;
    for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
      const nextRel = path.join(dirRel, entry.name);
      if (entry.isDirectory()) {
        walkSourceFiles(nextRel);
      } else if (/\.(ts|tsx)$/.test(entry.name)) {
        const content = readFile(nextRel);
        for (const pattern of bannedBillingPatterns) {
          if (pattern.test(content)) {
            billingViolations.push(`${nextRel} matched ${pattern.toString()}`);
          }
        }
      }
    }
  }

  for (const dir of sourceDirs) {
    walkSourceFiles(dir);
  }

  check(
    'Source code contains zero billing-gated Firebase Auth APIs (SMS MFA, Phone Auth, Blaze/Identity Platform)',
    billingViolations.length === 0,
    billingViolations.length > 0
      ? `Found billing-gated references: ${billingViolations.join('; ')}`
      : 'No billing-gated references found.'
  );

  let failed = 0;
  for (const item of checks) {
    if (item.ok) {
      console.log(`PASS: ${item.name}`);
    } else {
      failed += 1;
      console.error(`FAIL: ${item.name} -> ${item.detail}`);
    }
  }

  assert.equal(failed, 0, `${failed} Firestore security policy check(s) failed.`);
  console.log(`\nAll ${checks.length} Firestore policy & zero-billing checks passed.`);
}

runChecks();
