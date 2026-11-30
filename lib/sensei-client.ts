'use client';

import { auth } from '@/lib/firebase';
import { UiLocale } from '@/lib/koto-i18n';

export interface SenseiApiResponse<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  data: T & { error?: string };
}

export async function postSenseiApi<T = Record<string, unknown>>(
  payload: Record<string, unknown>,
  uiLocale: UiLocale = 'vi'
): Promise<SenseiApiResponse<T>> {
  const user = auth.currentUser;
  if (!user) {
    return {
      ok: false,
      status: 401,
      data: {
        error:
          uiLocale === 'vi'
            ? 'Vui lòng đăng nhập tài khoản Google để sử dụng AI Sensei.'
            : 'Please sign in with Google to access AI Sensei.',
      } as T & { error?: string },
    };
  }

  const sendWithToken = async (forceRefresh: boolean) => {
    const idToken = await user.getIdToken(forceRefresh);
    return fetch('/api/sensei', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(payload),
    });
  };

  let res = await sendWithToken(false);
  if (res.status === 401) {
    res = await sendWithToken(true);
  }

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  return {
    ok: res.ok,
    status: res.status,
    data,
  };
}
