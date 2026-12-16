'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { KotoProvider, useKoto } from '@/context/KotoContext';
import { LoginGateView } from '@/components/views/LoginGateView';

function LoginPageContent() {
  const router = useRouter();
  const { firebaseUser, userAccount, authLoading, isEmailUnverified } = useKoto();

  useEffect(() => {
    if (
      !authLoading &&
      firebaseUser &&
      !firebaseUser.isAnonymous &&
      !isEmailUnverified &&
      userAccount?.status === 'active'
    ) {
      router.replace('/');
    }
  }, [authLoading, firebaseUser, isEmailUnverified, userAccount?.status, router]);

  return <LoginGateView />;
}

export function LoginClientWorkspace() {
  return (
    <KotoProvider>
      <LoginPageContent />
    </KotoProvider>
  );
}
