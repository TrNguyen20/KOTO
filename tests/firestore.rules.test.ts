import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';

const BOOTSTRAP_EMAIL = 'trung.persie96@gmail.com';
const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');

let testEnv: RulesTestEnvironment;

function serverTs() {
  return firebase.firestore.FieldValue.serverTimestamp();
}

function buildValidUserDoc(
  uid: string,
  overrides: Partial<{
    displayName: string;
    role: 'admin' | 'student';
    status: 'pending' | 'active' | 'suspended';
    activeLessonNumber: number;
    completedLessonsCount: number;
    createdAt: unknown;
    updatedAt: unknown;
    lastLoginAt: unknown;
  }> = {}
) {
  return {
    uid,
    displayName: 'KOTO Learner',
    role: 'student',
    status: 'pending',
    activeLessonNumber: 1,
    completedLessonsCount: 0,
    createdAt: serverTs(),
    updatedAt: serverTs(),
    lastLoginAt: serverTs(),
    ...overrides,
  };
}

function buildZeroProgressDoc(uid: string, overrides: Record<string, unknown> = {}) {
  return {
    uid,
    activeJlpt: 'N5',
    activeLessonNumber: 1,
    completedLessons: [],
    srsQueue: [],
    srsReviewedCount: 0,
    srsMasteredCount: 0,
    studyTasks: [
      { id: 't1', label: 'Vocab', minutes: 10, done: false },
    ],
    bookmarkedKanji: [],
    lessonDraft: {},
    lessonStats: {},
    weeklyMinutes: [0, 0, 0, 0, 0, 0, 0],
    weeklyWeekKey: '2026-W50',
    streakDays: 0,
    lastStudyDate: '',
    examBestScore: 0,
    showFurigana: true,
    furiganaMode: 'always',
    studyGoal: 'jlpt',
    showRomaji: true,
    audioEnabled: true,
    speechRate: 1.0,
    preferredVoice: 'Kore',
    progressUpdatedAtMs: 1700000000000,
    lastSyncedDeviceId: 'dev_web_01',
    lastSyncedDeviceLabel: 'Chrome Desktop',
    uiLocale: 'vi',
    updatedAt: serverTs(),
    ...overrides,
  };
}

function buildValidSrsCard(uid: string, cardId: string) {
  return {
    id: cardId,
    uid,
    front: '日本語',
    reading: 'にほんご',
    meaning: 'Japanese language',
    jlpt: 'N5',
    context: 'L01',
    lesson: 1,
    kind: 'vocab',
    reps: 1,
    intervalDays: 1,
    easeFactor: 2.5,
    lapses: 0,
    dueAt: 1700000000000,
    relearnDueAt: 0,
    lastReviewedAt: 1700000000000,
    updatedAt: serverTs(),
  };
}

describe('KOTO Firestore Security Rules (Emulator Suite)', () => {
  before(async () => {
    const rules = fs.readFileSync(RULES_PATH, 'utf8');
    testEnv = await initializeTestEnvironment({
      projectId: 'demo-koto-mastery',
      firestore: {
        rules,
      },
    });
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
  });

  after(async () => {
    await testEnv.cleanup();
  });

  it('denies unauthenticated access globally (including unknown collections)', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(anonDb.doc('users/u1').get());
    await assertFails(anonDb.doc('curriculumOverrides/n5_custom').get());
    await assertFails(anonDb.doc('arbitraryCollection/doc1').get());
    await assertFails(anonDb.doc('arbitraryCollection/doc1').set({ foo: 'bar' }));
  });

  it('rejects unverified email even when claiming bootstrap admin email', async () => {
    const spoofAdminDb = testEnv
      .authenticatedContext('spoof_admin', {
        email: BOOTSTRAP_EMAIL,
        email_verified: false,
      })
      .firestore();

    await assertFails(
      spoofAdminDb.doc('users/spoof_admin').set(
        buildValidUserDoc('spoof_admin', { role: 'admin', status: 'active' })
      )
    );
    await assertFails(spoofAdminDb.doc('adminConfig/sheets').get());
  });

  it('allows valid pending signup for students and blocks privilege escalation on create', async () => {
    const studentDb = testEnv
      .authenticatedContext('student_1', {
        email: 'student1@example.com',
        email_verified: true,
      })
      .firestore();

    // Attack: trying to self-assign role: 'admin'
    await assertFails(
      studentDb.doc('users/student_1').set(
        buildValidUserDoc('student_1', { role: 'admin', status: 'pending' })
      )
    );

    // Attack: trying to bypass manual approval with status: 'active'
    await assertFails(
      studentDb.doc('users/student_1').set(
        buildValidUserDoc('student_1', { role: 'student', status: 'active' })
      )
    );

    // Attack: injecting ghost fields or forging timestamps
    await assertFails(
      studentDb.doc('users/student_1').set({
        ...buildValidUserDoc('student_1'),
        isVip: true,
      })
    );
    await assertFails(
      studentDb.doc('users/student_1').set(
        buildValidUserDoc('student_1', {
          createdAt: firebase.firestore.Timestamp.fromMillis(1000),
        })
      )
    );

    // Valid student pending signup
    await assertSucceeds(
      studentDb.doc('users/student_1').set(buildValidUserDoc('student_1'))
    );
    await assertSucceeds(
      studentDb.doc('users/student_1/private/info').set({
        uid: 'student_1',
        email: 'student1@example.com',
        photoURL: '',
        updatedAt: serverTs(),
      })
    );
    await assertSucceeds(
      studentDb.doc('users/student_1/progress/main').set(buildZeroProgressDoc('student_1'))
    );
  });

  it('blocks pending and suspended users from reading subcollections or curriculumOverrides', async () => {
    await testEnv.withSecurityRulesDisabled(async (adminCtx) => {
      const db = adminCtx.firestore();
      await db.doc('users/pending_u').set(buildValidUserDoc('pending_u', { status: 'pending' }));
      await db.doc('users/pending_u/progress/main').set(buildZeroProgressDoc('pending_u'));
      await db.doc('users/pending_u/private/info').set({
        uid: 'pending_u',
        email: 'pending@example.com',
        photoURL: '',
        updatedAt: serverTs(),
      });

      await db.doc('users/susp_u').set(buildValidUserDoc('susp_u', { status: 'suspended' }));
      await db.doc('users/susp_u/progress/main').set(buildZeroProgressDoc('susp_u'));
      await db.doc('users/susp_u/srsCards/c1').set(buildValidSrsCard('susp_u', 'c1'));
      await db.doc('curriculumOverrides/n5_custom').set({
        id: 'n5_custom',
        jlpt: 'N5',
        customVocab: [],
        customDrills: [],
        updatedByUid: 'admin_1',
        updatedAt: serverTs(),
      });
    });

    const pendingDb = testEnv
      .authenticatedContext('pending_u', { email: 'pending@example.com', email_verified: true })
      .firestore();
    const suspDb = testEnv
      .authenticatedContext('susp_u', { email: 'susp@example.com', email_verified: true })
      .firestore();

    // Pending user can read root users/{uid} (LoginGateView), but NOT subcollections or overrides
    await assertSucceeds(pendingDb.doc('users/pending_u').get());
    await assertFails(pendingDb.doc('users/pending_u/progress/main').get());
    await assertFails(pendingDb.doc('users/pending_u/private/info').get());
    await assertFails(pendingDb.doc('curriculumOverrides/n5_custom').get());
    await assertFails(pendingDb.doc('users/pending_u/srsCards/c1').set(buildValidSrsCard('pending_u', 'c1')));

    // Self-promotion blocked
    await assertFails(
      pendingDb.doc('users/pending_u').update({ status: 'active', updatedAt: serverTs() })
    );

    // Suspended user: can read root status to see Suspended gate, blocked from updating root or reading/writing anything else
    await assertSucceeds(suspDb.doc('users/susp_u').get());
    await assertFails(
      suspDb.doc('users/susp_u').update({ displayName: 'Hack', updatedAt: serverTs(), lastLoginAt: serverTs() })
    );
    await assertFails(suspDb.doc('users/susp_u/progress/main').get());
    await assertFails(suspDb.doc('users/susp_u/srsCards/c1').get());
    await assertFails(suspDb.doc('curriculumOverrides/n5_custom').get());
  });

  it('enforces admin approval lifecycle, schema caps on progress, and cross-user isolation', async () => {
    const adminDb = testEnv
      .authenticatedContext('admin_uid', { email: BOOTSTRAP_EMAIL, email_verified: true })
      .firestore();
    const student1Db = testEnv
      .authenticatedContext('student_1', { email: 's1@example.com', email_verified: true })
      .firestore();
    const student2Db = testEnv
      .authenticatedContext('student_2', { email: 's2@example.com', email_verified: true })
      .firestore();

    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await db.doc('users/admin_uid').set(
        buildValidUserDoc('admin_uid', { role: 'admin', status: 'active' })
      );
      await db.doc('users/student_1').set(buildValidUserDoc('student_1', { status: 'pending' }));
      await db.doc('users/student_1/progress/main').set(buildZeroProgressDoc('student_1'));
      await db.doc('users/student_2').set(buildValidUserDoc('student_2', { status: 'active' }));
      await db.doc('users/student_2/progress/main').set(buildZeroProgressDoc('student_2'));
    });

    // Admin approves student_1 -> active
    await assertSucceeds(
      adminDb.doc('users/student_1').update({ status: 'active', updatedAt: serverTs() })
    );

    // Active student_1 can now read & update progress/main and srsCards
    await assertSucceeds(student1Db.doc('users/student_1/progress/main').get());
    await assertSucceeds(
      student1Db.doc('users/student_1/progress/main').update(
        buildZeroProgressDoc('student_1', {
          activeJlpt: 'N1',
          activeLessonNumber: 102,
          weeklyMinutes: [10, 20, 0, 45, 0, 15, 30],
        })
      )
    );

    // Invalid weeklyMinutes rejected (negative, >1440, wrong length)
    await assertFails(
      student1Db.doc('users/student_1/progress/main').update(
        buildZeroProgressDoc('student_1', { weeklyMinutes: [10, 20, -1, 0, 0, 0, 0] })
      )
    );
    await assertFails(
      student1Db.doc('users/student_1/progress/main').update(
        buildZeroProgressDoc('student_1', { weeklyMinutes: [10, 1441, 0, 0, 0, 0, 0] })
      )
    );
    await assertFails(
      student1Db.doc('users/student_1/progress/main').update(
        buildZeroProgressDoc('student_1', { weeklyMinutes: [10, 20, 30] })
      )
    );

    // Oversized lessonDraft (>120 keys) rejected
    const hugeDraft: Record<string, (string | null)[]> = {};
    for (let i = 0; i < 121; i += 1) {
      hugeDraft[`k_${i}`] = ['a'];
    }
    await assertFails(
      student1Db.doc('users/student_1/progress/main').update(
        buildZeroProgressDoc('student_1', { lessonDraft: hugeDraft })
      )
    );

    // Cross-user isolation & unfiltered list blocked
    await assertFails(student1Db.doc('users/student_2').get());
    await assertFails(student1Db.doc('users/student_2/progress/main').get());
    await assertFails(student1Db.collection('users').get());
    await assertSucceeds(student1Db.collection('users').where('uid', '==', 'student_1').get());
  });

  it('supports N5-N1 curriculumOverrides partitioning and protects adminConfig', async () => {
    const adminDb = testEnv
      .authenticatedContext('admin_uid', { email: BOOTSTRAP_EMAIL, email_verified: true })
      .firestore();
    const studentDb = testEnv
      .authenticatedContext('student_1', { email: 's1@example.com', email_verified: true })
      .firestore();

    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await db.doc('users/admin_uid').set(
        buildValidUserDoc('admin_uid', { role: 'admin', status: 'active' })
      );
      await db.doc('users/student_1').set(
        buildValidUserDoc('student_1', { status: 'active' })
      );
    });

    // Admin and active student can list curriculumOverrides even before overrides exist
    await assertSucceeds(adminDb.collection('curriculumOverrides').limit(5).get());
    await assertSucceeds(studentDb.collection('curriculumOverrides').limit(5).get());

    // Admin can write N2 & N1 custom override partitions
    await assertSucceeds(
      adminDb.doc('curriculumOverrides/n2_custom').set({
        id: 'n2_custom',
        jlpt: 'N2',
        customVocab: [{ id: 'v1', word: '抽象' }],
        customDrills: [],
        updatedByUid: 'admin_uid',
        updatedAt: serverTs(),
      })
    );
    await assertSucceeds(
      adminDb.doc('curriculumOverrides/n1_custom').set({
        id: 'n1_custom',
        jlpt: 'N1',
        customVocab: [],
        customDrills: [{ id: 'd1', prompt: 'Test N1' }],
        updatedByUid: 'admin_uid',
        updatedAt: serverTs(),
      })
    );

    // Invalid doc IDs rejected even for admin
    await assertFails(
      adminDb.doc('curriculumOverrides/n6_custom').set({
        id: 'n6_custom',
        customVocab: [],
        customDrills: [],
        updatedByUid: 'admin_uid',
        updatedAt: serverTs(),
      })
    );

    // Active student can read curriculumOverrides, cannot write overrides or read adminConfig
    await assertSucceeds(studentDb.doc('curriculumOverrides/n2_custom').get());
    await assertSucceeds(studentDb.collection('curriculumOverrides').get());
    await assertFails(
      studentDb.doc('curriculumOverrides/n5_custom').set({
        id: 'n5_custom',
        customVocab: [],
        customDrills: [],
        updatedByUid: 'student_1',
        updatedAt: serverTs(),
      })
    );
    await assertFails(studentDb.doc('adminConfig/sheets').get());
  });

  it('validates examAttempts N2/N1 scopes, immutability, and safe self-delete rules', async () => {
    const adminDb = testEnv
      .authenticatedContext('admin_uid', { email: BOOTSTRAP_EMAIL, email_verified: true })
      .firestore();
    const studentDb = testEnv
      .authenticatedContext('student_1', { email: 's1@example.com', email_verified: true })
      .firestore();

    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await db.doc('users/admin_uid').set(
        buildValidUserDoc('admin_uid', { role: 'admin', status: 'active' })
      );
      await db.doc('users/student_1').set(
        buildValidUserDoc('student_1', { status: 'active' })
      );
      await db.doc('users/student_1/private/info').set({
        uid: 'student_1',
        email: 's1@example.com',
        photoURL: '',
        updatedAt: serverTs(),
      });
      await db.doc('users/student_1/progress/main').set(buildZeroProgressDoc('student_1'));
      await db.doc('users/student_1/srsCards/c1').set(buildValidSrsCard('student_1', 'c1'));
    });

    // N2 exam attempt create succeeds, update fails (immutable)
    await assertSucceeds(
      studentDb.doc('users/student_1/examAttempts/ex_1').set({
        id: 'ex_1',
        uid: 'student_1',
        jlpt: 'N2',
        mode: 'mock',
        scope: 'n2-unit18',
        correctCount: 18,
        totalQuestions: 20,
        percentage: 90,
        scaledScore: 162,
        durationSec: 420,
        topicStats: {},
        missedQuestionIds: [],
        createdAt: serverTs(),
      })
    );
    await assertFails(
      studentDb.doc('users/student_1/examAttempts/ex_1').update({ scaledScore: 180 })
    );

    // Invalid scope rejected
    await assertFails(
      studentDb.doc('users/student_1/examAttempts/ex_2').set({
        id: 'ex_2',
        uid: 'student_1',
        jlpt: 'N1',
        mode: 'mock',
        scope: 'invalid-scope',
        correctCount: 10,
        totalQuestions: 20,
        percentage: 50,
        scaledScore: 90,
        durationSec: 300,
        topicStats: {},
        missedQuestionIds: [],
        createdAt: serverTs(),
      })
    );

    // Bootstrap admin cannot delete own root user doc
    const deleted = await adminDb.doc('users/admin_uid').delete().then(
      () => true,
      () => false
    );
    assert.equal(deleted, false);

    // Learner self-delete full cleanup succeeds (subcollections then root)
    await assertSucceeds(studentDb.doc('users/student_1/examAttempts/ex_1').delete());
    await assertSucceeds(studentDb.doc('users/student_1/srsCards/c1').delete());
    await assertSucceeds(studentDb.doc('users/student_1/private/info').delete());
    await assertSucceeds(studentDb.doc('users/student_1/progress/main').delete());
    await assertSucceeds(studentDb.doc('users/student_1').delete());
  });

  it('blocks anonymous and unverified accounts from Firestore and enforces strict verified email PII on private/info', async () => {
    const unverifiedDb = testEnv
      .authenticatedContext('unverified_u1', {
        email: 'unverified@example.com',
        email_verified: false,
        firebase: {
          sign_in_provider: 'password',
        },
      })
      .firestore();

    const verifiedPassDb = testEnv
      .authenticatedContext('pass_u1', {
        email: 'verified_pass@example.com',
        email_verified: true,
        firebase: {
          sign_in_provider: 'password',
        },
      })
      .firestore();

    const anonDb = testEnv
      .authenticatedContext('anon_u1', {
        firebase: {
          sign_in_provider: 'anonymous',
        },
      })
      .firestore();

    // Anonymous guest users must be blocked from writing or reading Firestore
    await assertFails(
      anonDb.doc('users/anon_u1').set(buildValidUserDoc('anon_u1', { status: 'pending' }))
    );
    await assertFails(anonDb.doc('users/anon_u1').get());
    await assertFails(anonDb.collection('curriculumOverrides').limit(5).get());

    // Unverified Email/Password user must be blocked from creating or reading Firestore
    await assertFails(
      unverifiedDb.doc('users/unverified_u1').set(buildValidUserDoc('unverified_u1'))
    );
    await assertFails(unverifiedDb.doc('users/unverified_u1').get());

    // Verified Email/Password user cannot self-assign admin or active status
    await assertFails(
      verifiedPassDb.doc('users/pass_u1').set(buildValidUserDoc('pass_u1', { role: 'admin', status: 'active' }))
    );
    await assertFails(
      verifiedPassDb.doc('users/pass_u1').set(buildValidUserDoc('pass_u1', { status: 'active' }))
    );

    // Valid verified Email/Password pending signup
    await assertSucceeds(verifiedPassDb.doc('users/pass_u1').set(buildValidUserDoc('pass_u1')));
    await assertSucceeds(
      verifiedPassDb.doc('users/pass_u1/private/info').set({
        uid: 'pass_u1',
        email: 'verified_pass@example.com',
        authProvider: 'password',
        photoURL: '',
        updatedAt: serverTs(),
      })
    );

    // Empty email or unauthorized phoneNumber / phone provider in private/info must fail
    await assertFails(
      verifiedPassDb.doc('users/pass_u1/private/info').set({
        uid: 'pass_u1',
        email: '',
        authProvider: 'password',
        photoURL: '',
        updatedAt: serverTs(),
      })
    );
    await assertFails(
      verifiedPassDb.doc('users/pass_u1/private/info').set({
        uid: 'pass_u1',
        email: 'verified_pass@example.com',
        phoneNumber: '+84912345678',
        authProvider: 'password',
        photoURL: '',
        updatedAt: serverTs(),
      })
    );
  });
});

