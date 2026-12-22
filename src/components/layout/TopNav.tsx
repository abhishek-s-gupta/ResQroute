'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, Search, Globe, UserCheck, Radio, ArrowLeft } from 'lucide-react';
import { Locale, t } from '@/lib/i18n';

interface NotificationItem {
  id: number;
  title: string;
  message: string;
  severity: string;
  isRead: boolean;
  createdAt: string;
}

export function TopNav({
  locale,
  onToggleLocale,
  searchQuery,
  onSearchChange,
}: {
  locale: Locale;
  onToggleLocale: () => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
}) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [open, setOpen] = useState(false);

  const loadNotifications = async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
      }
    } catch {
      // Ignore network hiccup
    }
  };

  useEffect(() => {
    loadNotifications();
    const es = new EventSource('/api/events');
    es.addEventListener('notification', () => {
      loadNotifications();
    });
    return () => es.close();
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markAllRead = async () => {
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    loadNotifications();
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shrink-0">
      {/* Back Arrow + Global Search */}
      <div className="flex items-center gap-3 w-full max-w-md">
        <Link
          href="/"
          title="Back to Portal"
          className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery || ''}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder={t(locale, 'searchPlaceholder')}
            className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-400"
          />
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-4">
        {/* Operational Status */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold tracking-wide">
          <Radio className="w-3.5 h-3.5 animate-pulse" />
          <span>{t(locale, 'operationalStatus')}</span>
        </div>

        {/* Language Toggle (EN / HI) */}
        <button
          onClick={onToggleLocale}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
          title="Switch Language (English / Hindi)"
        >
          <Globe className="w-3.5 h-3.5" />
          <span>{locale === 'en' ? 'EN' : 'हिं'}</span>
        </button>

        {/* Notification Center */}
        <div className="relative">
          <button
            onClick={() => setOpen((o) => !o)}
            className="relative p-2 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {open && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-lg shadow-lg z-50 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">
                  {t(locale, 'notifications')}
                </span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="p-4 text-xs text-slate-500 text-center">
                    {t(locale, 'noNotifications')}
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 text-xs ${n.isRead ? 'bg-white' : 'bg-slate-50'}`}
                    >
                      <div className="font-semibold text-slate-900">{n.title}</div>
                      <div className="text-slate-600 mt-0.5">{n.message}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <div className="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center">
            <UserCheck className="w-4 h-4" />
          </div>
          <div className="hidden sm:block text-left">
            <div className="text-xs font-semibold text-slate-900 leading-none">
              Vikram Mehta
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Chief Dispatcher</div>
          </div>
        </div>
      </div>
    </header>
  );
}
