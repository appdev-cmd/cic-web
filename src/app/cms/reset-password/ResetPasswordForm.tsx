'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, Eye, EyeOff, LoaderCircle, LockKeyhole } from 'lucide-react';
import { completeCmsPasswordResetAction } from './actions';

interface ResetPasswordFormProps {
  tokenHash: string;
  isSetupMode: boolean;
}

export function ResetPasswordForm({ tokenHash, isSetupMode }: Readonly<ResetPasswordFormProps>) {
  const [state, formAction, isPending] = useActionState(completeCmsPasswordResetAction, null);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  return (
    <form action={formAction} className="auth-form">
      <input type="hidden" name="tokenHash" value={tokenHash} />

      {state?.error ? (
        <div role="alert" className="auth-alert">
          <AlertCircle aria-hidden="true" />
          <p>{state.error}</p>
        </div>
      ) : null}

      <label className="auth-field">
        <span>Mật khẩu mới</span>
        <span className="auth-input-wrap">
          <LockKeyhole aria-hidden="true" />
          <input
            name="newPassword"
            type={showNew ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Tối thiểu 8 ký tự"
            minLength={8}
            maxLength={128}
            required
            autoFocus
            style={{ paddingRight: '2.75rem' }}
          />
          <button
            type="button"
            onClick={() => setShowNew((v) => !v)}
            aria-label={showNew ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'}
            className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </span>
      </label>

      <label className="auth-field">
        <span>Xác nhận mật khẩu mới</span>
        <span className="auth-input-wrap">
          <LockKeyhole aria-hidden="true" />
          <input
            name="confirmPassword"
            type={showConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Nhập lại mật khẩu mới"
            minLength={8}
            maxLength={128}
            required
            style={{ paddingRight: '2.75rem' }}
          />
          <button
            type="button"
            onClick={() => setShowConfirm((v) => !v)}
            aria-label={showConfirm ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'}
            className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </span>
      </label>

      <button className="auth-primary-button" type="submit" disabled={isPending} aria-disabled={isPending}>
        {isPending ? (
          <LoaderCircle className="animate-spin" aria-hidden="true" />
        ) : (
          <CheckCircle2 aria-hidden="true" />
        )}
        <span>
          {isPending
            ? 'Đang lưu mật khẩu…'
            : isSetupMode
            ? 'Kích hoạt & Lưu mật khẩu'
            : 'Lưu mật khẩu mới'}
        </span>
      </button>

      <Link href="/cms/login" className="auth-secondary-link">
        Quay lại trang đăng nhập
      </Link>
    </form>
  );
}
