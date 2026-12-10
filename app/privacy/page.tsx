import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { PrivacyInteractiveShell } from '@/components/PrivacyInteractiveShell';
import { PRIVACY_META, PRIVACY_SECTIONS } from '@/lib/privacy-content';

export const metadata: Metadata = {
  title: "Privacy Policy — KOTO (KOTO's Apps)",
  description:
    "Bilingual English and Vietnamese Privacy Policy for KOTO (KOTO's Apps), detailing Google Sign-In OAuth data usage, Firebase Firestore storage, local browser storage, and user deletion rights.",
  alternates: {
    canonical: '/privacy',
  },
  openGraph: {
    title: "Privacy Policy — KOTO (KOTO's Apps)",
    description:
      "Bilingual English and Vietnamese Privacy Policy for KOTO (KOTO's Apps) at https://koto-2ip.pages.dev/.",
    type: 'website',
  },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-on-surface/10 print:hidden">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            href="/"
            className="font-serif text-lg font-bold tracking-tight text-primary whitespace-nowrap shrink-0"
          >
            KOTO 言登
          </Link>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-on-surface-variant"
            aria-label="Privacy policy quick navigation"
          >
            <a
              href="#section-1"
              className="hover:text-on-surface hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#section-2"
              className="hover:text-on-surface hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Data Collected
            </a>
            <a
              href="#section-4"
              className="hover:text-on-surface hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Google API Policy
            </a>
            <a
              href="#section-7"
              className="hover:text-on-surface hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Your Rights
            </a>
          </nav>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to KOTO</span>
          </Link>
        </div>
      </header>

      {/* Main Editorial Content */}
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        {/* Document Masthead */}
        <section className="max-w-3xl pb-8 mb-8 border-b border-on-surface/10">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-outline mb-3 tabular-nums">
            <span>{PRIVACY_META.appName}</span>
            <span aria-hidden="true">·</span>
            <span>Effective {PRIVACY_META.effectiveDateEn}</span>
            <span aria-hidden="true">·</span>
            <span>Hiệu lực {PRIVACY_META.effectiveDateVi}</span>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-on-surface text-balance leading-tight">
            Privacy Policy · Chính sách Bảo mật
          </h1>

          <p className="mt-4 text-[15px] sm:text-base text-on-surface-variant leading-relaxed">
            Transparent data practices for learners using{' '}
            <strong className="font-semibold text-on-surface">{PRIVACY_META.appName}</strong> at{' '}
            <a
              href={PRIVACY_META.domain}
              className="text-primary underline underline-offset-4 hover:text-primary-container"
            >
              {PRIVACY_META.domain}
            </a>
            . Minh bạch quy trình thu thập, bảo vệ và quyền kiểm soát dữ liệu cá nhân của học viên
            trên hệ sinh thái học tiếng Nhật KOTO.
          </p>

          {/* Structured Compliance Summary Grid */}
          <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 p-5 rounded-md bg-surface-container-low border border-on-surface/10 text-xs">
            <div className="space-y-0.5">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-outline">
                Application / Ứng dụng
              </dt>
              <dd className="font-medium text-on-surface">{PRIVACY_META.appName}</dd>
            </div>
            <div className="space-y-0.5">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-outline">
                Official Domain / Tên miền chính thức
              </dt>
              <dd className="font-mono text-on-surface">{PRIVACY_META.domain}</dd>
            </div>
            <div className="space-y-0.5">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-outline">
                Privacy Contact / Email liên hệ
              </dt>
              <dd>
                <a
                  href={`mailto:${PRIVACY_META.contactEmail}`}
                  className="font-mono text-primary hover:underline underline-offset-4"
                >
                  {PRIVACY_META.contactEmail}
                </a>
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-outline">
                Account Deletion / Xóa dữ liệu
              </dt>
              <dd className="text-on-surface">
                Self-service in-app or via email · Tự xóa trong ứng dụng hoặc qua email
              </dd>
            </div>
          </dl>
        </section>

        <PrivacyInteractiveShell>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Sticky Editorial Table of Contents */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24 print:hidden">
              <div className="p-5 rounded-md bg-surface-container-low border border-on-surface/10">
                <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-outline mb-3">
                  Contents · Mục lục
                </div>
                <ol className="space-y-2 text-xs">
                  {PRIVACY_SECTIONS.map((sec) => (
                    <li key={sec.id}>
                      <a
                        href={`#${sec.id}`}
                        className="group flex items-baseline gap-2.5 text-on-surface-variant hover:text-primary transition-colors"
                      >
                        <span className="font-mono text-[11px] text-outline group-hover:text-primary tabular-nums shrink-0">
                          {sec.number}.
                        </span>
                        <span className="leading-snug">
                          <span className="privacy-lang-en font-medium text-on-surface group-hover:text-primary">
                            {sec.titleEn}
                          </span>
                          <span className="privacy-lang-vi block text-[11px] text-outline mt-0.5">
                            {sec.titleVi}
                          </span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ol>
              </div>
            </aside>

            {/* Primary Bilingual Policy Prose */}
            <div className="lg:col-span-8 max-w-3xl space-y-10">
              {PRIVACY_SECTIONS.map((sec) => (
                <article
                  key={sec.id}
                  id={sec.id}
                  className="scroll-mt-24 pb-8 border-b border-on-surface/10 last:border-b-0 space-y-5"
                >
                  <header className="space-y-1">
                    <h2 className="font-serif text-xl sm:text-2xl font-bold text-on-surface leading-snug text-balance">
                      <span className="font-mono text-base text-primary mr-2 tabular-nums">
                        {sec.number}.
                      </span>
                      <span className="privacy-lang-en">{sec.titleEn}</span>
                    </h2>
                    <p className="privacy-lang-vi font-serif text-base sm:text-lg font-semibold text-on-surface-variant">
                      {sec.titleVi}
                    </p>
                  </header>

                  {/* English Compliance Text */}
                  <div className="privacy-lang-en space-y-3 text-[15px] leading-[1.7] text-on-surface">
                    {sec.paragraphsEn.map((paragraph, idx) => (
                      <p key={idx}>{paragraph}</p>
                    ))}
                    {sec.bulletsEn && sec.bulletsEn.length > 0 && (
                      <ul className="space-y-2.5 pl-5 list-disc marker:text-primary/70 text-on-surface">
                        {sec.bulletsEn.map((bullet, idx) => (
                          <li key={idx}>{bullet}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Vietnamese Companion Text */}
                  <div className="privacy-lang-vi pt-4 border-t border-on-surface/8 space-y-3 text-[15px] leading-[1.7] text-on-surface-variant">
                    {sec.paragraphsVi.map((paragraph, idx) => (
                      <p key={idx}>{paragraph}</p>
                    ))}
                    {sec.bulletsVi && sec.bulletsVi.length > 0 && (
                      <ul className="space-y-2.5 pl-5 list-disc marker:text-outline text-on-surface-variant">
                        {sec.bulletsVi.map((bullet, idx) => (
                          <li key={idx}>{bullet}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </PrivacyInteractiveShell>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-on-surface/10 bg-surface-container-low/60 print:hidden">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-outline">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-serif font-semibold text-on-surface">
              {PRIVACY_META.appName}
            </span>
            <span aria-hidden="true">·</span>
            <span>Japanese Language Mastery Ecosystem</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="hover:text-primary hover:underline underline-offset-4 transition-colors"
            >
              Home / Trang chủ
            </Link>
            <span aria-hidden="true">·</span>
            <Link
              href="/login"
              className="hover:text-primary hover:underline underline-offset-4 transition-colors"
            >
              Sign In / Đăng nhập
            </Link>
            <span aria-hidden="true">·</span>
            <a
              href={`mailto:${PRIVACY_META.contactEmail}`}
              className="font-mono hover:text-primary hover:underline underline-offset-4 transition-colors"
            >
              {PRIVACY_META.contactEmail}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
