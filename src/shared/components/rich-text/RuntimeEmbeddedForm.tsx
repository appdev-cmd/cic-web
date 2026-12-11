'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Send } from 'lucide-react';
import { FormConsentCheckbox, FormFieldError } from '@/shared/components/forms/FormConsentCheckbox';
import { validateConsent, validateEmail, validatePhone } from '@/shared/lib/form-validation';
import { isThankYouPath, trackFormConversion } from '@/shared/lib/analytics';

type RawFieldOption = string | { label?: string; value?: string };

interface NormalizedFieldOption {
  label: string;
  value: string;
}

function normalizeFieldOptions(options?: RawFieldOption[]): NormalizedFieldOption[] {
  if (!Array.isArray(options)) return [];
  return options
    .map((opt): NormalizedFieldOption | null => {
      if (typeof opt === 'string') {
        const text = opt.trim();
        return text ? { label: text, value: text } : null;
      }
      if (opt && typeof opt === 'object') {
        const label = String(opt.label ?? opt.value ?? '').trim();
        const value = String(opt.value ?? opt.label ?? '').trim();
        return label || value ? { label: label || value, value: value || label } : null;
      }
      return null;
    })
    .filter((item): item is NormalizedFieldOption => Boolean(item));
}

interface PublicFormField {
  id: string;
  fieldKey: string;
  label: string;
  fieldType: string;
  placeholder?: string;
  helpText?: string;
  options?: RawFieldOption[];
  isRequired: boolean;
}

interface PublicFormData {
  id: string;
  code: string;
  title: string;
  description: string;
  submitButtonText: string;
  successMessage: string;
  redirectUrl: string;
  fields: PublicFormField[];
}

interface RuntimeEmbeddedFormProps {
  formCodeOrId: string;
  workspace?: 'vi' | 'en';
  sourceType?: string;
  ctaId?: string;
  compact?: boolean;
  onSuccess?: () => void;
}

export const RuntimeEmbeddedForm: React.FC<RuntimeEmbeddedFormProps> = ({
  formCodeOrId,
  workspace = 'vi',
  sourceType = 'rich_text_embed',
  ctaId,
  compact = false,
  onSuccess,
}) => {
  const [formState, setFormState] = useState<{ key: string; data: PublicFormData | null }>({
    key: '',
    data: null,
  });
  const [values, setValues] = useState<Record<string, string | boolean | string[]>>({});
  const [defaultConsent, setDefaultConsent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const requestKey = `${workspace}:${formCodeOrId}`;
  const loading = formState.key !== requestKey;
  const form = formState.key === requestKey ? formState.data : null;

  useEffect(() => {
    let active = true;
    fetch(`/api/forms/${encodeURIComponent(formCodeOrId)}?workspace=${workspace}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PublicFormData | null) => {
        if (!active) return;
        setFormState({ key: requestKey, data });
      })
      .catch(() => {
        if (active) setFormState({ key: requestKey, data: null });
      });
    return () => {
      active = false;
    };
  }, [formCodeOrId, workspace, requestKey]);

  if (loading) {
    return (
      <div className="my-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
        <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />
        <div className="mt-4 space-y-3">
          <div className="h-10 w-full animate-pulse rounded-xl bg-slate-200" />
          <div className="h-10 w-full animate-pulse rounded-xl bg-slate-200" />
        </div>
      </div>
    );
  }

  if (!form) return null;

  const hasExplicitConsentField = form.fields.some((field) => field.fieldType === 'consent');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const lang = workspace === 'en' ? 'en' : 'vi';
    const nextErrors: Record<string, string> = {};

    for (const field of form.fields) {
      const val = values[field.fieldKey];
      const hasOptions = Array.isArray(field.options) && field.options.length > 0;
      if (field.isRequired) {
        const empty =
          field.fieldType === 'consent' || (field.fieldType === 'checkbox' && !hasOptions)
            ? val !== true
            : Array.isArray(val)
            ? val.length === 0
            : !String(val || '').trim();
        if (empty) {
          nextErrors[field.fieldKey] =
            field.fieldType === 'consent'
              ? (validateConsent(false, lang) || '')
              : lang === 'en'
              ? `Please complete ${field.label}.`
              : `Vui lòng nhập ${field.label}.`;
          continue;
        }
      }
      if (field.fieldType === 'email' && typeof val === 'string' && val.trim()) {
        const emailErr = validateEmail(val, lang, false);
        if (emailErr) nextErrors[field.fieldKey] = emailErr;
      }
      if (field.fieldType === 'phone' && typeof val === 'string' && val.trim()) {
        const phoneErr = validatePhone(val, lang, false);
        if (phoneErr) nextErrors[field.fieldKey] = phoneErr;
      }
    }

    if (!hasExplicitConsentField) {
      const consentErr = validateConsent(defaultConsent, lang);
      if (consentErr) nextErrors.__defaultConsent = consentErr;
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const submissionValues = hasExplicitConsentField
      ? values
      : { ...values, consent: defaultConsent };

    setSubmitting(true);
    try {
      const safeCtaId = ctaId && /^\d+$/.test(ctaId.trim()) ? ctaId.trim() : undefined;
      const res = await fetch('/api/forms/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formId: form.id,
          sourceType,
          sourcePath: typeof window !== 'undefined' ? window.location.pathname : undefined,
          ctaId: safeCtaId,
          honeypot,
          values: submissionValues,
        }),
      });
      const json = await res.json();
      if (!res.ok || json?.success === false) {
        throw new Error(json?.error || 'Không thể gửi biểu mẫu lúc này.');
      }
      setSubmittedMsg(json?.successMessage || form.successMessage);
      setValues({});
      setDefaultConsent(false);
      setFieldErrors({});
      onSuccess?.();
      const targetRedirect = (json?.redirectUrl || form.redirectUrl || '').trim();
      const conversionDetail = {
        formId: form.code || form.id,
        formName: form.title,
        requestId: json?.submissionId ? `form:${json.submissionId}` : undefined,
        leadType: 'consultation' as const,
      };
      if (
        targetRedirect &&
        ((targetRedirect.startsWith('/') && !targetRedirect.startsWith('//')) || /^https?:\/\//i.test(targetRedirect))
      ) {
        if (!isThankYouPath(targetRedirect)) {
          trackFormConversion(conversionDetail);
        }
        window.location.assign(targetRedirect);
      } else {
        trackFormConversion(conversionDetail);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi gửi biểu mẫu.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-500/15';
  const inputErrorClass =
    'w-full rounded-xl border border-red-500 bg-red-50/30 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-red-500 focus:bg-white focus:ring-2 focus:ring-red-500/15';

  return (
    <div
      className={
        compact
          ? 'space-y-4'
          : 'my-6 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm'
      }
    >
      {!compact && (
        <div className="mb-4 border-b border-slate-100 pb-3">
          <h3 className="text-lg font-extrabold text-slate-900">{form.title}</h3>
          {form.description && (
            <p className="mt-1 text-xs leading-relaxed text-slate-500">{form.description}</p>
          )}
        </div>
      )}

      {submittedMsg ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center">
          <CheckCircle2 className="mb-2 h-8 w-8 text-emerald-600" />
          <p className="text-sm font-bold text-emerald-900">{submittedMsg}</p>
        </div>
      ) : (
        <form noValidate onSubmit={handleSubmit} className="space-y-3.5">
          {/* Anti-spam honeypot */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="hidden"
            aria-hidden="true"
          />

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {form.fields.map((field) => {
            const val = values[field.fieldKey];
            const fieldError = fieldErrors[field.fieldKey];
            const normalizedOptions = normalizeFieldOptions(field.options);
            const hasOptions = normalizedOptions.length > 0;
            if (field.fieldType === 'consent' || (field.fieldType === 'checkbox' && !hasOptions)) {
              if (field.fieldType === 'consent') {
                return (
                  <FormConsentCheckbox
                    key={field.id}
                    id={`rt_${form.id}_${field.fieldKey}`}
                    checked={val === true}
                    onChange={(checked) => {
                      setValues((prev) => ({ ...prev, [field.fieldKey]: checked }));
                      clearFieldError(field.fieldKey);
                    }}
                    error={fieldError}
                    locale={workspace}
                    label={field.label}
                    compact
                  />
                );
              }
              return (
                <div key={field.id}>
                  <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={val === true}
                      onChange={(e) => {
                        setValues((prev) => ({ ...prev, [field.fieldKey]: e.target.checked }));
                        clearFieldError(field.fieldKey);
                      }}
                      className="mt-0.5 h-4 w-4 rounded accent-orange-600"
                    />
                    <span>
                      {field.label}
                      {field.isRequired && <span className="ml-0.5 text-rose-500">*</span>}
                    </span>
                  </label>
                  <FormFieldError message={fieldError} />
                </div>
              );
            }

            if (field.fieldType === 'checkbox' && hasOptions) {
              const selectedItems = Array.isArray(val) ? val : [];
              return (
                <div key={field.id} className="space-y-1.5">
                  <span className="block text-xs font-bold text-slate-700">
                    {field.label}
                    {field.isRequired && <span className="ml-0.5 text-rose-500">*</span>}
                  </span>
                  <div className={`space-y-1.5 rounded-xl border p-3 ${fieldError ? 'border-red-300 bg-red-50/40' : 'border-slate-200 bg-slate-50/60'}`}>
                    {normalizedOptions.map((opt, optIdx) => {
                      const checked = selectedItems.includes(opt.value);
                      return (
                        <label key={`${opt.value}-${optIdx}`} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setValues((prev) => {
                                const current = Array.isArray(prev[field.fieldKey])
                                  ? (prev[field.fieldKey] as string[])
                                  : [];
                                const next = e.target.checked
                                  ? Array.from(new Set([...current, opt.value]))
                                  : current.filter((item) => item !== opt.value);
                                return { ...prev, [field.fieldKey]: next };
                              });
                              clearFieldError(field.fieldKey);
                            }}
                            className="h-4 w-4 rounded accent-orange-600"
                          />
                          <span>{opt.label}</span>
                        </label>
                      );
                    })}
                  </div>
                  <FormFieldError message={fieldError} />
                  {field.helpText && <p className="text-[11px] text-slate-400">{field.helpText}</p>}
                </div>
              );
            }

            if (field.fieldType === 'radio' && hasOptions) {
              return (
                <div key={field.id} className="space-y-1.5">
                  <span className="block text-xs font-bold text-slate-700">
                    {field.label}
                    {field.isRequired && <span className="ml-0.5 text-rose-500">*</span>}
                  </span>
                  <div className={`space-y-1.5 rounded-xl border p-3 ${fieldError ? 'border-red-300 bg-red-50/40' : 'border-slate-200 bg-slate-50/60'}`}>
                    {normalizedOptions.map((opt, optIdx) => (
                      <label key={`${opt.value}-${optIdx}`} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="radio"
                          name={`rt_${form.id}_${field.fieldKey}`}
                          value={opt.value}
                          checked={val === opt.value}
                          onChange={(e) => {
                            setValues((prev) => ({ ...prev, [field.fieldKey]: e.target.value }));
                            clearFieldError(field.fieldKey);
                          }}
                          className="h-4 w-4 accent-orange-600"
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                  <FormFieldError message={fieldError} />
                  {field.helpText && <p className="text-[11px] text-slate-400">{field.helpText}</p>}
                </div>
              );
            }

            return (
              <div key={field.id} className="space-y-1">
                <label className="block text-xs font-bold text-slate-700">
                  {field.label}
                  {field.isRequired && <span className="ml-0.5 text-rose-500">*</span>}
                </label>

                {field.fieldType === 'textarea' ? (
                  <textarea
                    rows={3}
                    placeholder={field.placeholder || ''}
                    value={String(val || '')}
                    onChange={(e) => {
                      setValues((prev) => ({ ...prev, [field.fieldKey]: e.target.value }));
                      clearFieldError(field.fieldKey);
                    }}
                    aria-invalid={!!fieldError}
                    className={`${fieldError ? inputErrorClass : inputClass} resize-y`}
                  />
                ) : field.fieldType === 'select' ? (
                  <select
                    value={String(val || '')}
                    onChange={(e) => {
                      setValues((prev) => ({ ...prev, [field.fieldKey]: e.target.value }));
                      clearFieldError(field.fieldKey);
                    }}
                    aria-invalid={!!fieldError}
                    className={fieldError ? inputErrorClass : inputClass}
                  >
                    <option value="">{field.placeholder || (workspace === 'en' ? '-- Select --' : '-- Chọn --')}</option>
                    {normalizedOptions.map((opt, optIdx) => (
                      <option key={`${opt.value}-${optIdx}`} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={
                      field.fieldType === 'email'
                        ? 'email'
                        : field.fieldType === 'phone'
                        ? 'tel'
                        : field.fieldType === 'number'
                        ? 'number'
                        : field.fieldType === 'date'
                        ? 'date'
                        : 'text'
                    }
                    placeholder={field.placeholder || ''}
                    value={String(val || '')}
                    onChange={(e) => {
                      setValues((prev) => ({ ...prev, [field.fieldKey]: e.target.value }));
                      clearFieldError(field.fieldKey);
                    }}
                    aria-invalid={!!fieldError}
                    className={fieldError ? inputErrorClass : inputClass}
                  />
                )}

                <FormFieldError message={fieldError} />
                {field.helpText && <p className="text-[11px] text-slate-400">{field.helpText}</p>}
              </div>
            );
          })}

          {!hasExplicitConsentField && (
            <FormConsentCheckbox
              id={`rt_${form.id}_default_consent`}
              checked={defaultConsent}
              onChange={(checked) => {
                setDefaultConsent(checked);
                clearFieldError('__defaultConsent');
              }}
              error={fieldErrors.__defaultConsent}
              locale={workspace}
              compact
            />
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span>{submitting ? (workspace === 'en' ? 'Submitting...' : 'Đang gửi...') : form.submitButtonText}</span>
          </button>
        </form>
      )}
    </div>
  );
};
