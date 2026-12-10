'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, LoaderCircle, Mail, Send } from 'lucide-react';
import { requestCmsForgotPasswordAction } from './actions';

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(requestCmsForgotPasswordAction, null);

  return (
    <form action={formAction} className="auth-form">
      {state?.error ? (
        <div role="alert" className="auth-alert">
          <AlertCircle aria-hidden="true" />
          <p>{state.error}</p>
        </div>
      ) : null}

      {state?.sent && state.message ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs leading-relaxed text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <p className="m-0">{state.message}</p>
        </div>
      ) : null}

      <label className="auth-field">
        <span>Email tài khoản</span>
        <span className="auth-input-wrap">
          <Mail aria-hidden="true" />
          <input
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="tenban@cic.com.vn"
            required
            autoFocus
          />
        </span>
      </label>

      <button className="auth-primary-button" type="submit" disabled={isPending} aria-disabled={isPending}>
        {isPending ? (
          <LoaderCircle className="animate-spin" aria-hidden="true" />
        ) : (
          <Send aria-hidden="true" />
        )}
        <span>{isPending ? 'Đang gửi liên kết…' : 'Gửi liên kết đặt lại mật khẩu'}</span>
      </button>

      <Link href="/cms/login" className="auth-secondary-link">
        Quay lại trang đăng nhập
      </Link>
    </form>
  );
}
