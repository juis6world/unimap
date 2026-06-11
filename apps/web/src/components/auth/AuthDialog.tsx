'use client';

import { useTranslations } from 'next-intl';

import { Dialog } from '@/components/common/Dialog';
import { cn } from '@/lib/cn';
import { useUiStore } from '@/store/ui.store';

import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';

export function AuthDialog() {
  const t = useTranslations('auth.dialog');
  const tCommon = useTranslations('common');

  const { isOpen, mode } = useUiStore((s) => s.authDialog);
  const close = useUiStore((s) => s.closeAuthDialog);
  const setMode = useUiStore((s) => s.setAuthDialogMode);

  return (
    <Dialog open={isOpen} onClose={close} hideHeader closeLabel={tCommon('close')} size="sm">
      <div className="flex flex-col gap-5">
        <div className="inline-flex self-center rounded-full bg-surface-container p-1">
          <button
            type="button"
            onClick={() => setMode('signIn')}
            className={cn(
              'h-9 rounded-full px-4 text-label-large transition-colors',
              mode === 'signIn'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface',
            )}
          >
            {t('signInTab')}
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={cn(
              'h-9 rounded-full px-4 text-label-large transition-colors',
              mode === 'register'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface',
            )}
          >
            {t('registerTab')}
          </button>
        </div>
        {mode === 'signIn' ? (
          <LoginForm onSuccess={close} onSwitchToRegister={() => setMode('register')} />
        ) : (
          <RegisterForm onSuccess={close} onSwitchToSignIn={() => setMode('signIn')} />
        )}
      </div>
    </Dialog>
  );
}
