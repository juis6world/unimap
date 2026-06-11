'use client';

import { useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useState } from 'react';
import { toast } from 'sonner';

import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { Button, Card, Field, Input } from '@/components/ui';
import { api } from '@/lib/api';
import { useT } from '@/lib/i18n';

/** Map a login failure to a precise message key (a CORS/network failure must not
 * be mislabeled as a wrong password). */
function loginErrorKey(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    if (status === 401) return 'login.err401';
    if (status === 403) return 'login.err403';
    if (status === 429) return 'login.err429';
    if (status === undefined) return 'login.errNetwork';
  }
  return 'login.errGeneric';
}

export function LoginGate({ notAdmin }: { notAdmin?: boolean }) {
  const qc = useQueryClient();
  const t = useT();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/login', { email: email.trim(), password });
      await qc.invalidateQueries({ queryKey: ['me'] });
    } catch (error) {
      toast.error(t(loginErrorKey(error)));
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await api.post('/auth/logout');
    await qc.invalidateQueries({ queryKey: ['me'] });
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <div className="mb-1 flex items-start justify-between gap-2">
          <h1 className="text-xl font-semibold text-slate-900">{t('login.title')}</h1>
          <LanguageSwitcher />
        </div>
        <p className="mb-5 text-sm text-slate-500">{t('login.subtitle')}</p>
        {notAdmin ? (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {t('login.notAdmin')}
            <button onClick={() => void logout()} className="ml-1 underline">
              {t('login.logout')}
            </button>
          </div>
        ) : null}
        <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-3">
          <Field label={t('login.email')}>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@unimap.local"
              required
            />
          </Field>
          <Field label={t('login.password')}>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </Field>
          <Button type="submit" disabled={loading}>
            {loading ? t('login.submitting') : t('login.submit')}
          </Button>
        </form>
      </Card>
    </div>
  );
}
