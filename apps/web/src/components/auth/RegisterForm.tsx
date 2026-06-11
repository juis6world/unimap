'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { useRegister } from '@/hooks/auth/useRegister';

import { authErrorKey } from './auth.errors';
import { registerSchema, type RegisterValues } from './auth.schemas';

type RegisterFormProps = {
  onSuccess: () => void;
  onSwitchToSignIn: () => void;
};

export function RegisterForm({ onSuccess, onSwitchToSignIn }: RegisterFormProps) {
  const t = useTranslations('auth');
  const tValidation = useTranslations('auth.validation');
  const tErrors = useTranslations('auth.errors');

  const registerMutation = useRegister();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: '', password: '', passwordConfirm: '' },
    mode: 'onSubmit',
  });

  const onSubmit = handleSubmit(async ({ email, password }) => {
    try {
      await registerMutation.mutateAsync({ email, password });
      toast.success(t('register.success'));
      onSuccess();
    } catch (error) {
      const key = authErrorKey(error);
      toast.error(tErrors(key));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div>
        <h3 className="text-title-large font-medium">{t('register.title')}</h3>
        <p className="mt-1 text-body-medium text-on-surface-variant">{t('register.subtitle')}</p>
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
        autoComplete="new-password"
        label={t('fields.password')}
        placeholder={t('fields.passwordPlaceholder')}
        error={errors.password ? tValidation(errors.password.message as string) : undefined}
        {...register('password')}
      />
      <Input
        type="password"
        autoComplete="new-password"
        label={t('fields.passwordConfirm')}
        placeholder={t('fields.passwordPlaceholder')}
        error={
          errors.passwordConfirm ? tValidation(errors.passwordConfirm.message as string) : undefined
        }
        {...register('passwordConfirm')}
      />
      <Button type="submit" loading={isSubmitting || registerMutation.isPending} fullWidth>
        {isSubmitting || registerMutation.isPending
          ? t('register.submitting')
          : t('register.submit')}
      </Button>
      <button
        type="button"
        onClick={onSwitchToSignIn}
        className="self-center text-label-large text-primary hover:underline"
      >
        {t('register.switchToSignIn')}
      </button>
    </form>
  );
}
