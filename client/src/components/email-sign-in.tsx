import { zodResolver } from '@hookform/resolvers/zod';
import {
  passwordLoginSchema,
  registerSchema,
  type PasswordLoginInput,
  type RegisterInput,
  type SessionUser,
} from '@dbys/shared';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/form';
import { api } from '@/lib/api';
import { useSetUser } from '@/lib/hooks';

/** Email and password, for people who would rather not use Google. */
export function EmailSignIn() {
  const [creating, setCreating] = useState(false);
  return (
    <div className="mt-6">
      {creating ? <RegisterForm /> : <LoginForm />}
      <p className="mt-4 text-sm text-muted">
        {creating ? 'Already have an account?' : 'New here?'}{' '}
        <button
          type="button"
          className="font-semibold text-brand underline underline-offset-4"
          onClick={() => setCreating(!creating)}
        >
          {creating ? 'Log in' : 'Create an account'}
        </button>
      </p>
    </div>
  );
}

function useSignIn<T>(path: '/auth/login' | '/auth/register') {
  const setUser = useSetUser();
  // Once the user is set, the guest-only route moves them on to where they were going.
  return useMutation({
    mutationFn: (values: T) => api.post<{ user: SessionUser }>(path, values),
    onSuccess: ({ user }) => setUser(user),
  });
}

const Failure = ({ message }: { message: string }) => (
  <p className="text-sm font-medium text-bad" role="alert">
    {message}
  </p>
);

function LoginForm() {
  const form = useForm<PasswordLoginInput>({
    resolver: zodResolver(passwordLoginSchema),
    defaultValues: { email: '', password: '' },
  });
  const send = useSignIn<PasswordLoginInput>('/auth/login');
  const { errors } = form.formState;

  return (
    <form className="grid gap-3" noValidate onSubmit={form.handleSubmit((v) => send.mutate(v))}>
      <Field label="Email" error={errors.email?.message}>
        <Input type="email" autoComplete="email" {...form.register('email')} />
      </Field>
      <Field label="Password" error={errors.password?.message}>
        <Input type="password" autoComplete="current-password" {...form.register('password')} />
      </Field>
      {send.isError && <Failure message={send.error.message} />}
      <Button type="submit" loading={send.isPending}>
        Log in
      </Button>
    </form>
  );
}

function RegisterForm() {
  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { firstName: '', lastName: '', email: '', password: '' },
  });
  const send = useSignIn<RegisterInput>('/auth/register');
  const { errors } = form.formState;

  return (
    <form className="grid gap-3" noValidate onSubmit={form.handleSubmit((v) => send.mutate(v))}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="First name" error={errors.firstName?.message}>
          <Input autoComplete="given-name" {...form.register('firstName')} />
        </Field>
        <Field label="Last name" error={errors.lastName?.message}>
          <Input autoComplete="family-name" {...form.register('lastName')} />
        </Field>
      </div>
      <Field label="Email" error={errors.email?.message}>
        <Input type="email" autoComplete="email" {...form.register('email')} />
      </Field>
      <Field label="Password" error={errors.password?.message} hint="At least 8 characters.">
        <Input type="password" autoComplete="new-password" {...form.register('password')} />
      </Field>
      {send.isError && <Failure message={send.error.message} />}
      <Button type="submit" loading={send.isPending}>
        Create account
      </Button>
    </form>
  );
}
