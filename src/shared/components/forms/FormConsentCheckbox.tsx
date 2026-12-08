'use client';

import React from 'react';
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
  const copy = label || FORM_CONSENT_COPY[locale];
  const errorId = `${id}-error`;

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="flex items-start gap-2.5 cursor-pointer select-none">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-required="true"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 accent-orange-600 focus:ring-2 cursor-pointer ${
            error ? 'ring-2 ring-red-500/40' : 'focus:ring-orange-500/30'
          }`}
        />
        <span
          className={`${
            compact ? 'text-xs' : 'text-[13px]'
          } font-medium leading-relaxed text-slate-600`}
        >
          {copy} <span className="font-bold text-orange-600">*</span>
        </span>
      </label>
      <FormFieldError id={errorId} message={error} className="pl-6" />
    </div>
  );
};
