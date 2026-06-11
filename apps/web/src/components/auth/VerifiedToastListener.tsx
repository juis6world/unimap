'use client';

import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { toast } from 'sonner';

import { useRouter, usePathname } from '@/i18n/navigation';

/**
 * Listens for `?verified=1` in the URL (set by the backend after email confirmation
 * via `GET /api/auth/verify` 302 redirect to APP_URL) and shows a toast once.
 * Cleans the search param afterwards so a refresh does not re-trigger.
 */
export function VerifiedToastListener() {
  const t = useTranslations('auth');
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (searchParams.get('verified') !== '1') return;
    toast.success(t('verifiedToast'));
    const next = new URLSearchParams(searchParams.toString());
    next.delete('verified');
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  }, [searchParams, router, pathname, t]);

  return null;
}
