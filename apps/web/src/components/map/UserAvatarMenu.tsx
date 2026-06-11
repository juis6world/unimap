'use client';

import { useTranslations, useLocale } from 'next-intl';
import {
  MdAccountCircle,
  MdAdminPanelSettings,
  MdCheck,
  MdDarkMode,
  MdLanguage,
  MdLightMode,
  MdLogin,
  MdLogout,
  MdPersonAdd,
  MdSettingsBrightness,
} from 'react-icons/md';
import { toast } from 'sonner';

import { Menu, MenuDivider, MenuItem, MenuLabel } from '@/components/common/Menu';
import { useThemeStore, type ThemeMode } from '@/components/providers/ThemeProvider';
import { useLogout } from '@/hooks/auth/useLogout';
import { usePathname, useRouter } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { cn } from '@/lib/cn';
import { useAuthStore } from '@/store/auth.store';
import { useUiStore } from '@/store/ui.store';

function deriveInitials(email: string | null | undefined): string {
  if (!email) return '?';
  const handle = email.split('@')[0] ?? email;
  const parts = handle.split(/[.\-_]/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return handle.slice(0, 2).toUpperCase();
}

export function UserAvatarMenu() {
  const t = useTranslations('auth.menu');
  const tCommon = useTranslations('common');

  const snapshot = useAuthStore((s) => s.snapshot);
  const openAuthDialog = useUiStore((s) => s.openAuthDialog);
  const logout = useLogout();

  const themeMode = useThemeStore((s) => s.mode);
  const setThemeMode = useThemeStore((s) => s.setMode);

  const router = useRouter();
  const pathname = usePathname();
  const locale = useLocale() as AppLocale;

  const isAuthenticated = snapshot.kind === 'authenticated' && !snapshot.isAnonymous;
  const initials = isAuthenticated ? deriveInitials(snapshot.email) : null;

  const roleLabel =
    snapshot.kind === 'authenticated'
      ? snapshot.role === 'admin'
        ? t('admin')
        : snapshot.isAnonymous
          ? t('guest')
          : t('user')
      : t('guest');

  const switchLocale = (next: AppLocale): void => {
    if (next === locale) return;
    router.replace(pathname, { locale: next });
  };

  return (
    <Menu
      trigger={
        <button
          type="button"
          aria-label={isAuthenticated ? (snapshot.email ?? roleLabel) : roleLabel}
          className={cn(
            'flex h-10 items-center gap-2 rounded-full border border-outline-variant bg-surface-container-high px-2 text-on-surface shadow-elev-1',
            'transition-colors hover:bg-surface-container',
          )}
        >
          {isAuthenticated && initials ? (
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary text-label-large font-semibold text-on-primary">
              {initials}
            </span>
          ) : (
            <span className="inline-flex text-2xl text-on-surface-variant">
              <MdAccountCircle />
            </span>
          )}
          <span className="hidden pe-1 text-sm text-label-large md:inline">{roleLabel}</span>
        </button>
      }
    >
      {snapshot.kind === 'authenticated' && !snapshot.isAnonymous ? (
        <>
          <MenuLabel>{snapshot.email ?? t('user')}</MenuLabel>
          {snapshot.role === 'admin' ? (
            <MenuItem disabled leading={<MdAdminPanelSettings />}>
              {t('myAccount')}
            </MenuItem>
          ) : null}
          <MenuDivider />
        </>
      ) : (
        <>
          <MenuItem leading={<MdLogin />} onClick={() => openAuthDialog('signIn')}>
            {t('signIn')}
          </MenuItem>
          <MenuItem leading={<MdPersonAdd />} onClick={() => openAuthDialog('register')}>
            {t('register')}
          </MenuItem>
          <MenuDivider />
        </>
      )}

      <MenuLabel>{t('language')}</MenuLabel>
      <MenuItem
        leading={<MdLanguage />}
        trailing={locale === 'uk' ? <MdCheck /> : null}
        onClick={() => switchLocale('uk')}
      >
        {t('languageUk')}
      </MenuItem>
      <MenuItem
        leading={<MdLanguage />}
        trailing={locale === 'en' ? <MdCheck /> : null}
        onClick={() => switchLocale('en')}
      >
        {t('languageEn')}
      </MenuItem>

      <MenuDivider />

      <MenuLabel>{t('theme')}</MenuLabel>
      {(
        [
          { key: 'light', label: t('themeLight'), icon: <MdLightMode /> },
          { key: 'dark', label: t('themeDark'), icon: <MdDarkMode /> },
          { key: 'system', label: t('themeSystem'), icon: <MdSettingsBrightness /> },
        ] as Array<{ key: ThemeMode; label: string; icon: React.ReactNode }>
      ).map((option) => (
        <MenuItem
          key={option.key}
          leading={option.icon}
          trailing={themeMode === option.key ? <MdCheck /> : null}
          onClick={() => setThemeMode(option.key)}
        >
          {option.label}
        </MenuItem>
      ))}

      {snapshot.kind === 'authenticated' && !snapshot.isAnonymous ? (
        <>
          <MenuDivider />
          <MenuItem
            leading={<MdLogout />}
            onClick={async () => {
              try {
                await logout.mutateAsync();
                toast.success(t('signOut'));
              } catch {
                toast.error(tCommon('error.generic'));
              }
            }}
          >
            {t('signOut')}
          </MenuItem>
        </>
      ) : null}
    </Menu>
  );
}
