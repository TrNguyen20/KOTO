import { initializeApp, getApp, getApps } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getAuth,
  GoogleAuthProvider,
  linkWithCredential,
  linkWithPopup,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '@/firebase-applet-config.json';

export const SHEETS_OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/spreadsheets',
] as const;

const SHEETS_TOKEN_TTL_MS = 55 * 60 * 1000;

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Basic identity provider (openid/email/profile only — never triggers sensitive Drive/Sheets consent for regular users)
const loginProvider = new GoogleAuthProvider();

// Dedicated Admin Sheets/Drive provider matching Google Cloud Console Data Access scopes
const sheetsProvider = new GoogleAuthProvider();
for (const scope of SHEETS_OAUTH_SCOPES) {
  sheetsProvider.addScope(scope);
}

// Keep OAuth access token strictly in JS memory — never store in localStorage/sessionStorage
let isSigningIn = false;
let cachedAccessToken: string | null = null;
let cachedTokenExpiresAtMs: number | null = null;
let connectionTested = false;

export async function testFirestoreConnection(): Promise<boolean> {
  if (connectionTested) return true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    connectionTested = true;
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firestore appears offline. Verify Firebase configuration.');
      return false;
    }
    // Missing test/connection doc or permission rule still confirms server reachability
    connectionTested = true;
    return true;
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function clearSheetsAccessToken(): void {
  cachedAccessToken = null;
  cachedTokenExpiresAtMs = null;
}

export function getAccessToken(): string | null {
  if (!cachedAccessToken) return null;
  if (cachedTokenExpiresAtMs !== null && Date.now() >= cachedTokenExpiresAtMs) {
    cachedAccessToken = null;
    cachedTokenExpiresAtMs = null;
    return null;
  }
  return cachedAccessToken;
}

export function getSheetsTokenMeta(): {
  token: string | null;
  expiresAtMs: number | null;
  remainingMinutes: number;
  isExpired: boolean;
} {
  const token = getAccessToken();
  const expiresAtMs = token ? cachedTokenExpiresAtMs : null;
  const remainingMinutes =
    expiresAtMs !== null ? Math.max(0, Math.ceil((expiresAtMs - Date.now()) / 60_000)) : 0;
  return {
    token,
    expiresAtMs,
    remainingMinutes,
    isExpired: !token,
  };
}

export function initAuth(
  onUserSignedIn: (user: User, accessToken: string | null) => void,
  onUserSignedOut: () => void
) {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (isSigningIn) return;
      onUserSignedIn(user, getAccessToken());
    } else {
      clearSheetsAccessToken();
      onUserSignedOut();
    }
  });
}

export async function getAuthTokenClaims(user: User): Promise<{
  signInProvider: string | null;
  emailVerified: boolean;
}> {
  try {
    const tokenResult = await user.getIdTokenResult();
    return {
      signInProvider: tokenResult.signInProvider ?? null,
      emailVerified: tokenResult.claims.email_verified === true || user.emailVerified,
    };
  } catch {
    return {
      signInProvider: user.providerData[0]?.providerId ?? null,
      emailVerified: user.emailVerified,
    };
  }
}

export async function googleSignIn(
  forceSelectAccount = false
): Promise<{ user: User; accessToken: string | null }> {
  isSigningIn = true;
  try {
    loginProvider.setCustomParameters({
      prompt: forceSelectAccount ? 'select_account consent' : 'select_account',
    });
    const result = await signInWithPopup(auth, loginProvider);
    // Basic login intentionally omits Drive/Sheets scopes; clear any prior Sheets token if UID changed
    clearSheetsAccessToken();
    return { user: result.user, accessToken: null };
  } finally {
    isSigningIn = false;
  }
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName?: string
): Promise<{ user: User; accessToken: null }> {
  isSigningIn = true;
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const trimmedName = (displayName || '').trim().slice(0, 120);
    if (trimmedName) {
      await updateProfile(cred.user, { displayName: trimmedName });
    }
    await sendEmailVerification(cred.user);
    clearSheetsAccessToken();
    return { user: cred.user, accessToken: null };
  } finally {
    isSigningIn = false;
  }
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<{ user: User; accessToken: null }> {
  isSigningIn = true;
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    clearSheetsAccessToken();
    return { user: cred.user, accessToken: null };
  } finally {
    isSigningIn = false;
  }
}

export async function resendVerificationEmail(): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('No signed-in user.');
  await sendEmailVerification(user);
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email);
}

export async function reloadCurrentAuthUser(): Promise<User | null> {
  const user = auth.currentUser;
  if (!user) return null;
  await user.reload();
  await user.getIdToken(true);
  return auth.currentUser;
}

export async function signInAsGuest(): Promise<{ user: User; accessToken: null }> {
  isSigningIn = true;
  try {
    const cred = await signInAnonymously(auth);
    clearSheetsAccessToken();
    return { user: cred.user, accessToken: null };
  } finally {
    isSigningIn = false;
  }
}

export async function linkCurrentUserWithGoogle(): Promise<User> {
  const user = auth.currentUser;
  if (!user) throw new Error('No signed-in user.');
  isSigningIn = true;
  try {
    loginProvider.setCustomParameters({ prompt: 'select_account' });
    const res = await linkWithPopup(user, loginProvider);
    await res.user.getIdToken(true);
    return res.user;
  } finally {
    isSigningIn = false;
  }
}

export async function linkCurrentUserWithEmail(
  email: string,
  password: string,
  displayName?: string
): Promise<User> {
  const user = auth.currentUser;
  if (!user) throw new Error('No signed-in user.');
  isSigningIn = true;
  try {
    const cred = EmailAuthProvider.credential(email, password);
    const res = await linkWithCredential(user, cred);
    const trimmedName = (displayName || '').trim().slice(0, 120);
    if (trimmedName && !res.user.displayName) {
      await updateProfile(res.user, { displayName: trimmedName });
    }
    if (!res.user.emailVerified) {
      await sendEmailVerification(res.user);
    }
    await res.user.getIdToken(true);
    return res.user;
  } finally {
    isSigningIn = false;
  }
}

export async function reauthenticateWithGooglePopup(): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('No signed-in user.');
  loginProvider.setCustomParameters({ prompt: 'select_account' });
  await reauthenticateWithPopup(user, loginProvider);
}

export async function reauthenticateWithEmailPassword(password: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error('No email account signed in.');
  const cred = EmailAuthProvider.credential(user.email, password);
  await reauthenticateWithCredential(user, cred);
}

export interface SheetsAuthResult {
  ok: boolean;
  accessToken: string | null;
  expiresAtMs: number | null;
  errorCode?: string;
  errorMessage?: string;
}

export async function authorizeGoogleSheets(): Promise<SheetsAuthResult> {
  isSigningIn = true;
  try {
    const customParams: Record<string, string> = {
      prompt: 'select_account consent',
    };
    if (auth.currentUser?.email) {
      customParams.login_hint = auth.currentUser.email;
    }
    sheetsProvider.setCustomParameters(customParams);

    const result = auth.currentUser
      ? await reauthenticateWithPopup(auth.currentUser, sheetsProvider)
      : await signInWithPopup(auth, sheetsProvider);

    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      cachedAccessToken = credential.accessToken;
      cachedTokenExpiresAtMs = Date.now() + SHEETS_TOKEN_TTL_MS;
      return {
        ok: true,
        accessToken: cachedAccessToken,
        expiresAtMs: cachedTokenExpiresAtMs,
      };
    }

    return {
      ok: false,
      accessToken: null,
      expiresAtMs: null,
      errorCode: 'missing-token',
      errorMessage: 'Google OAuth completed without returning a Sheets access token.',
    };
  } catch (err) {
    const rawCode = (err as { code?: string })?.code || 'oauth-error';
    const rawMsg = err instanceof Error ? err.message : String(err);
    const normalized = `${rawCode} ${rawMsg}`.toLowerCase();

    let errorCode = rawCode;
    if (normalized.includes('access_denied')) {
      errorCode = 'access_denied';
    } else if (normalized.includes('unauthorized-domain')) {
      errorCode = 'auth/unauthorized-domain';
    } else if (normalized.includes('popup-blocked')) {
      errorCode = 'auth/popup-blocked';
    } else if (
      normalized.includes('popup-closed-by-user') ||
      normalized.includes('cancelled-popup-request')
    ) {
      errorCode = 'auth/popup-closed-by-user';
    } else if (normalized.includes('user-mismatch')) {
      errorCode = 'auth/user-mismatch';
    }

    return {
      ok: false,
      accessToken: null,
      expiresAtMs: null,
      errorCode,
      errorMessage: rawMsg,
    };
  } finally {
    isSigningIn = false;
  }
}

export async function signOutUser(): Promise<void> {
  clearSheetsAccessToken();
  await auth.signOut();
}

export async function deleteCurrentAuthUser(): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await user.delete();
    clearSheetsAccessToken();
  } catch (err) {
    const code = (err as { code?: string })?.code;
    const providerIds = user.providerData.map((p) => p.providerId);
    const hasOnlyGoogle = providerIds.length === 1 && providerIds[0] === 'google.com';
    if (code === 'auth/requires-recent-login' && hasOnlyGoogle) {
      loginProvider.setCustomParameters({ prompt: 'select_account' });
      await reauthenticateWithPopup(user, loginProvider);
      await user.delete();
      clearSheetsAccessToken();
      return;
    }
    throw err;
  }
}
