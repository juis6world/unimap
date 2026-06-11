'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { useLogin } from '@/hooks/auth/useLogin';

import { authErrorKey } from './auth.errors';
import { signInSchema, type SignInValues } from './auth.schemas';

type LoginFormProps = {
  onSuccess: () => void;
  onSwitchToRegister: () => void;
};

export function LoginForm({ onSuccess, onSwitchToRegister }: LoginFormProps) {
  const t = useTranslations('auth');
  const tValidation = useTranslations('auth.validation');
  const tErrors = useTranslations('auth.errors');

  const login = useLogin();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onSubmit',
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await login.mutateAsync(values);
      toast.success(t('signIn.success'));
      onSuccess();
    } catch (error) {
      const key = authErrorKey(error);
      toast.error(tErrors(key));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div>
        <h3 className="text-title-large font-medium">{t('signIn.title')}</h3>
        <p className="mt-1 text-body-medium text-on-surface-variant">{t('signIn.subtitle')}</p>
      </div>
      <Input
        type="email"
        autoComplete="email"
        label={t('fields.email')}
        placeholder={t('fields.emailPlaceholder')}
        error={errors.email ? tValidation(errors.email.message as string) : undefined}
        {...register('email')}
      />
      <Input
        type="password"
        autoComplete="current-password"
        label={t('fields.password')}
        placeholder={t('fields.passwordPlaceholder')}
        error={errors.password ? tValidation(errors.password.message as string) : undefined}
        {...register('password')}
      />
      <Button type="submit" loading={isSubmitting || login.isPending} fullWidth>
        {isSubmitting || login.isPending ? t('signIn.submitting') : t('signIn.submit')}
      </Button>
      <button
        type="button"
        onClick={onSwitchToRegister}
        className="self-center text-label-large text-primary hover:underline"
      >
        {t('signIn.switchToRegister')}
      </button>
    </form>
  );
}
