'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

function LoginBootScreen() {
  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col items-center justify-between p-6">
      <div />
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="w-11 h-11 rounded-xs border border-primary/40 bg-surface-container-lowest flex items-center justify-center font-serif text-base font-bold text-primary">
          言登
        </div>
        <div className="inline-flex items-center gap-2 text-xs font-mono text-outline">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          <span>KOTO · Connecting Session...</span>
        </div>
      </div>
      <footer className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-outline">
        <span>KOTO (KOTO&apos;s Apps)</span>
        <span aria-hidden="true">·</span>
        <Link href="/privacy" className="hover:text-primary hover:underline underline-offset-4">
          Privacy Policy · Chính sách bảo mật
        </Link>
      </footer>
    </div>
  );
}

export default function LoginPage() {
  const [ClientWorkspace, setClientWorkspace] = useState<React.ComponentType | null>(null);

  useEffect(() => {
    let active = true;
    if (process.browser) {
      void import('@/components/LoginClientWorkspace').then((mod) => {
        if (active) {
          setClientWorkspace(() => mod.LoginClientWorkspace);
        }
      });
    }
    return () => {
      active = false;
    };
  }, []);

  if (!ClientWorkspace) {
    return <LoginBootScreen />;
  }

  return <ClientWorkspace />;
}
