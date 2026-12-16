export type KotoAuthProviderKind = 'google' | 'password' | 'anonymous' | 'multi';
export type FirestoreAuthProviderKind = 'google' | 'password' | 'multi';

export interface EmailValidationResult {
  ok: boolean;
  normalized: string;
  errorVi?: string;
  errorEn?: string;
}

export interface PasswordValidationResult {
  ok: boolean;
  score: 0 | 1 | 2 | 3;
  hasMinLength: boolean;
  hasLetter: boolean;
  hasNumber: boolean;
  errorVi?: string;
  errorEn?: string;
}

export interface LocalizedAuthErrorInfo {
  code: string;
  message: string;
  isProviderDisabled: boolean;
  isRecentLoginRequired: boolean;
  isCredentialInUse: boolean;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmailInput(rawEmail: string): EmailValidationResult {
  const normalized = rawEmail.trim().toLowerCase();
  if (!normalized || normalized.length > 180 || !EMAIL_REGEX.test(normalized)) {
    return {
      ok: false,
      normalized,
      errorVi: 'Địa chỉ email không hợp lệ.',
      errorEn: 'Please enter a valid email address.',
    };
  }
  return { ok: true, normalized };
}

export function validatePasswordStrength(password: string): PasswordValidationResult {
  const hasMinLength = password.length >= 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasExtra = password.length >= 12 && /[^A-Za-z0-9]/.test(password);

  let score: 0 | 1 | 2 | 3 = 0;
  if (hasMinLength && (hasLetter || hasNumber)) score = 1;
  if (hasMinLength && hasLetter && hasNumber) score = 2;
  if (hasMinLength && hasLetter && hasNumber && hasExtra) score = 3;

  if (!hasMinLength || !hasLetter || !hasNumber) {
    return {
      ok: false,
      score,
      hasMinLength,
      hasLetter,
      hasNumber,
      errorVi: 'Mật khẩu cần tối thiểu 8 ký tự, bao gồm cả chữ cái và chữ số.',
      errorEn: 'Password must be at least 8 characters and include both letters and numbers.',
    };
  }

  return {
    ok: true,
    score,
    hasMinLength,
    hasLetter,
    hasNumber,
  };
}

export function resolvePrimaryAuthProvider(
  providerIds: string[],
  isAnonymous = false
): KotoAuthProviderKind {
  if (isAnonymous) return 'anonymous';
  const normalized = new Set(
    providerIds.map((id) => {
      if (id === 'google.com') return 'google';
      if (id === 'password') return 'password';
      return id;
    })
  );

  const known: FirestoreAuthProviderKind[] = [];
  if (normalized.has('google')) known.push('google');
  if (normalized.has('password')) known.push('password');

  if (known.length > 1) return 'multi';
  if (known.length === 1) return known[0];
  return 'google';
}

export function resolveFirestoreAuthProvider(
  providerIds: string[]
): FirestoreAuthProviderKind {
  const resolved = resolvePrimaryAuthProvider(providerIds, false);
  return resolved === 'anonymous' ? 'google' : resolved;
}

export function formatAuthContactDisplay(
  email?: string | null,
  isAnonymous = false,
  locale: 'vi' | 'en' = 'vi'
): string {
  const cleanEmail = (email || '').trim();
  if (cleanEmail) return cleanEmail;
  if (isAnonymous) {
    return locale === 'vi' ? 'Phiên học thử (Guest)' : 'Guest Trial Session';
  }
  return locale === 'vi' ? 'Chưa có thông tin email' : 'No email info';
}

export function localizeFirebaseAuthError(
  err: unknown,
  locale: 'vi' | 'en'
): LocalizedAuthErrorInfo {
  const rawCode =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const rawMsg = err instanceof Error ? err.message : String(err || '');
  const code = rawCode.toLowerCase();
  const vi = locale === 'vi';

  const isProviderDisabled =
    code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation';
  const isRecentLoginRequired = code === 'auth/requires-recent-login';
  const isCredentialInUse =
    code === 'auth/credential-already-in-use' ||
    code === 'auth/email-already-in-use' ||
    code === 'auth/email-already-exists' ||
    code === 'auth/provider-already-linked';

  let message: string;

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      message = vi
        ? 'Email hoặc mật khẩu chưa chính xác. Vui lòng kiểm tra lại.'
        : 'Incorrect email or password. Please verify your credentials and try again.';
      break;
    case 'auth/invalid-email':
      message = vi ? 'Địa chỉ email không đúng định dạng.' : 'Invalid email address format.';
      break;
    case 'auth/email-already-in-use':
    case 'auth/email-already-exists':
      message = vi
        ? 'Email này đã được đăng ký với một phương thức khác (ví dụ Google). Hãy đăng nhập bằng phương thức đã dùng.'
        : 'This email is already registered with another sign-in method (such as Google). Please sign in using that method.';
      break;
    case 'auth/credential-already-in-use':
      message = vi
        ? 'Tài khoản này đã thuộc về một hồ sơ KOTO khác. Vui lòng đăng xuất học thử và đăng nhập trực tiếp.'
        : 'This credential is already linked to another KOTO account. Sign out of guest mode and sign in directly.';
      break;
    case 'auth/provider-already-linked':
      message = vi
        ? 'Phương thức xác thực này đã được liên kết với tài khoản của bạn.'
        : 'This authentication provider is already linked to your account.';
      break;
    case 'auth/weak-password':
      message = vi
        ? 'Mật khẩu quá yếu. Vui lòng dùng ít nhất 8 ký tự gồm chữ và số.'
        : 'Password is too weak. Use at least 8 characters with letters and numbers.';
      break;
    case 'auth/too-many-requests':
      message = vi
        ? 'Bạn đã thử quá nhiều lần. Vui lòng đợi vài phút rồi thử lại.'
        : 'Too many attempts. Please wait a few minutes and try again.';
      break;
    case 'auth/operation-not-allowed':
    case 'auth/admin-restricted-operation':
      message = vi
        ? 'Phương thức đăng nhập này chưa được bật trong Firebase Console (Authentication → Sign-in method). Quản trị viên cần bật nhà cung cấp miễn phí tương ứng (Email/Password hoặc Anonymous) để sử dụng.'
        : 'This sign-in provider is not yet enabled in Firebase Console (Authentication → Sign-in method). An administrator needs to enable Email/Password or Anonymous first.';
      break;
    case 'auth/unauthorized-domain':
      message = vi
        ? 'Tên miền hiện tại chưa được thêm vào Authorized Domains trong Firebase Authentication Settings.'
        : 'This domain is not listed under Authorized Domains in Firebase Authentication Settings.';
      break;
    case 'auth/popup-blocked':
      message = vi
        ? 'Trình duyệt đã chặn cửa sổ đăng nhập Google. Vui lòng cho phép popup cho trang này.'
        : 'Your browser blocked the Google sign-in popup. Please allow popups for this site.';
      break;
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      message = vi
        ? 'Cửa sổ đăng nhập đã bị đóng trước khi hoàn tất.'
        : 'Sign-in window was closed before completing.';
      break;
    case 'auth/requires-recent-login':
      message = vi
        ? 'Thao tác nhạy cảm yêu cầu bạn xác thực lại danh tính gần đây trước khi tiếp tục.'
        : 'This sensitive action requires recent re-authentication before proceeding.';
      break;
    default:
      message = rawMsg || (vi ? 'Xác thực không thành công. Vui lòng thử lại.' : 'Authentication failed. Please try again.');
  }

  return {
    code,
    message,
    isProviderDisabled,
    isRecentLoginRequired,
    isCredentialInUse,
  };
}
