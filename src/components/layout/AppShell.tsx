'use client';

import React, { Suspense, useState } from 'react';
import { Sidebar } from './Sidebar';
import { TopNav } from './TopNav';
import { Locale } from '@/lib/i18n';

export function AppShell({
  children,
  searchQuery,
  onSearchChange,
}: {
  children: React.ReactNode;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
}) {
  const [locale, setLocale] = useState<Locale>('en');

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Suspense fallback={<div className="w-64 bg-[#0f172a] shrink-0" />}>
        <Sidebar locale={locale} />
      </Suspense>
      <div className="flex-1 flex flex-col min-w-0">
        <TopNav
          locale={locale}
          onToggleLocale={() => setLocale((l) => (l === 'en' ? 'hi' : 'en'))}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
        />
        <main className="flex-1 p-6 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
