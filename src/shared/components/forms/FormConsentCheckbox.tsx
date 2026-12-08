'use client';

import React from 'react';
import Link from 'next/link';
import { AlertCircle } from 'lucide-react';
import { FORM_CONSENT_COPY, type FormLocale } from '@/shared/lib/form-validation';

interface FormFieldErrorProps {
  id?: string;
  message?: string;
  className?: string;
}

export const FormFieldError: React.FC<FormFieldErrorProps> = ({
  id,
  message,
  className = '',
}) => {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className={`mt-1 flex items-center gap-1.5 text-xs font-medium text-red-600 ${className}`}
    >
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      <span>{message}</span>
    </p>
  );
};

interface FormConsentCheckboxProps {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
  locale?: FormLocale;
  label?: string;
  compact?: boolean;
}

export const FormConsentCheckbox: React.FC<FormConsentCheckboxProps> = ({
  id,
  checked,
  onChange,
  error,
  locale = 'vi',
  label,
  compact = false,
}) => {
  const isEn = locale === 'en';
  const copy = label || FORM_CONSENT_COPY[locale];
  const privacyHref = isEn ? '/en/privacy' : '/privacy';
  const errorId = `${id}-error`;

  return (
    <div className="space-y-1">
      <div
        className={`rounded-xl border transition-colors ${
          error
            ? 'border-red-300 bg-red-50/70'
            : 'border-slate-200 bg-slate-50/80 hover:border-orange-300'
        } ${compact ? 'px-3 py-2.5' : 'px-3.5 py-3'}`}
      >
        <label htmlFor={id} className="flex items-start gap-2.5 cursor-pointer select-none">
          <input
            id={id}
            type="checkbox"
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            aria-required="true"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-orange-600 focus:ring-2 focus:ring-orange-500/30 cursor-pointer"
          />
          <span
            className={`${
              compact ? 'text-[11px]' : 'text-xs'
            } font-medium leading-relaxed text-slate-600`}
          >
            {copy} <span className="font-bold text-orange-600">*</span>{' '}
            <Link
              href={privacyHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="font-semibold text-orange-600 underline decoration-orange-300 underline-offset-2 hover:text-orange-700"
            >
              ({isEn ? 'Privacy Policy' : 'Chính sách bảo mật'})
            </Link>
          </span>
        </label>
      </div>
      <FormFieldError id={errorId} message={error} className="pl-1" />
    </div>
  );
};
