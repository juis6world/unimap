'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  MdApartment,
  MdEvent,
  MdLogout,
  MdMap,
  MdMeetingRoom,
  MdOutlineExplore,
  MdPeople,
} from 'react-icons/md';

import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { LoginGate } from '@/components/LoginGate';
import { api } from '@/lib/api';
import { useT } from '@/lib/i18n';
import type { Me } from '@/lib/types';
import { BuildingsSection } from '@/sections/BuildingsSection';
import { EventsSection } from '@/sections/EventsSection';
import { FloorMapsSection } from '@/sections/FloorMapsSection';
import { RoomsSection } from '@/sections/RoomsSection';
import { UsersSection } from '@/sections/UsersSection';

type TabKey = 'buildings' | 'maps' | 'rooms' | 'events' | 'users';

const TABS: { key: TabKey; labelKey: string; icon: React.ReactNode }[] = [
  { key: 'buildings', labelKey: 'nav.buildings', icon: <MdApartment /> },
  { key: 'maps', labelKey: 'nav.maps', icon: <MdMap /> },
  { key: 'rooms', labelKey: 'nav.rooms', icon: <MdMeetingRoom /> },
  { key: 'events', labelKey: 'nav.events', icon: <MdEvent /> },
  { key: 'users', labelKey: 'nav.users', icon: <MdPeople /> },
];

export default function AdminPage() {
  const qc = useQueryClient();
  const t = useT();
  const [tab, setTab] = useState<TabKey>('buildings');

  const meQuery = useQuery({
    queryKey: ['me'],
    queryFn: async (): Promise<Me> => {
      const { data } = await api.get<Me>('/auth/me');
      return data;
    },
    retry: false,
  });

  if (meQuery.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-slate-500">
        {t('app.loading')}
      </div>
    );
  }

  const me = meQuery.data;
  const isAdmin = me?.kind === 'authenticated' && me.role === 'admin';

  if (!isAdmin) {
    return <LoginGate notAdmin={me?.kind === 'authenticated'} />;
  }

  const logout = async () => {
    await api.post('/auth/logout');
    await qc.invalidateQueries({ queryKey: ['me'] });
  };

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Top bar */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-blue-700 text-lg text-white">
            <MdOutlineExplore />
          </span>
          <span className="text-base font-semibold text-slate-900">Unimap</span>
          <span className="hidden text-sm text-slate-400 sm:inline">· {t('app.subtitle')}</span>
        </div>
        <div className="flex items-center gap-3">
          <LanguageSwitcher />
          <span className="hidden text-sm text-slate-600 sm:inline">{me.email}</span>
          <button
            type="button"
            onClick={() => void logout()}
            title={t('header.logout')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200"
          >
            <MdLogout />
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        {/* Sidebar */}
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-56 shrink-0 flex-col gap-1 border-r border-slate-200 bg-white p-3 sm:flex">
          <p className="px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            {t('nav.section')}
          </p>
          {TABS.map((item) => (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                tab === item.key
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              {t(item.labelKey)}
            </button>
          ))}
        </aside>

        {/* Mobile tabs */}
        <nav className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-slate-200 bg-white py-1 sm:hidden">
          {TABS.map((item) => (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={`flex flex-col items-center rounded-lg px-2 py-1 text-[10px] ${
                tab === item.key ? 'text-blue-700' : 'text-slate-500'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              {t(item.labelKey)}
            </button>
          ))}
        </nav>

        {/* Content */}
        <main className="min-w-0 flex-1 p-4 pb-20 sm:p-6 sm:pb-6">
          {tab === 'buildings' ? <BuildingsSection /> : null}
          {tab === 'maps' ? <FloorMapsSection /> : null}
          {tab === 'rooms' ? <RoomsSection /> : null}
          {tab === 'events' ? <EventsSection /> : null}
          {tab === 'users' ? <UsersSection /> : null}
        </main>
      </div>
    </div>
  );
}
