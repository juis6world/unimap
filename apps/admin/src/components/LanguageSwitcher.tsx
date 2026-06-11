'use client';

import { useI18n, type Locale } from '@/lib/i18n';

const OPTIONS: { value: Locale; label: string }[] = [
  { value: 'uk', label: 'UA' },
  { value: 'en', label: 'EN' },
];

export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t('lang.switch')}
      title={t('lang.switch')}
      className={`inline-flex items-center rounded-full border border-slate-200 bg-slate-100 p-0.5 ${className}`}
    >
      {OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => setLocale(opt.value)}
          aria-pressed={locale === opt.value}
          className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
            locale === opt.value
              ? 'bg-white text-blue-700 shadow-sm'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
