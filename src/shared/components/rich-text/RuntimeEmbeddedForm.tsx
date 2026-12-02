'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Send } from 'lucide-react';

interface PublicFormField {
  id: string;
  fieldKey: string;
  label: string;
  fieldType: string;
  placeholder?: string;
  helpText?: string;
  options?: Array<{ label: string; value: string }>;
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
  compact?: boolean;
  onSuccess?: () => void;
}

export const RuntimeEmbeddedForm: React.FC<RuntimeEmbeddedFormProps> = ({
  formCodeOrId,
  workspace = 'vi',
  sourceType = 'rich_text_embed',
  compact = false,
  onSuccess,
}) => {
  const [formState, setFormState] = useState<{ key: string; data: PublicFormData | null }>({
    key: '',
    data: null,
  });
  const [values, setValues] = useState<Record<string, string | boolean>>({});
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    for (const field of form.fields) {
      if (field.isRequired) {
        const val = values[field.fieldKey];
        const empty = typeof val === 'boolean' ? !val : !String(val || '').trim();
        if (empty) {
          setError(
            workspace === 'en'
              ? `Please complete required field: ${field.label}`
              : `Vui lòng điền thông tin bắt buộc: ${field.label}`
          );
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/forms/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formId: form.id,
          sourceType,
          sourcePath: typeof window !== 'undefined' ? window.location.pathname : undefined,
          honeypot,
          values,
        }),
      });
      const json = await res.json();
      if (!res.ok || json?.success === false) {
        throw new Error(json?.error || 'Không thể gửi biểu mẫu lúc này.');
      }
      setSubmittedMsg(json?.successMessage || form.successMessage);
      setValues({});
      onSuccess?.();
      if (form.redirectUrl && /^(\/|https?:\/\/)/i.test(form.redirectUrl)) {
        window.location.href = form.redirectUrl;
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi gửi biểu mẫu.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-500/15';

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
        <form onSubmit={handleSubmit} className="space-y-3.5">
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
            if (field.fieldType === 'checkbox') {
              return (
                <label key={field.id} className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(val)}
                    onChange={(e) => setValues((prev) => ({ ...prev, [field.fieldKey]: e.target.checked }))}
                    className="mt-0.5 h-4 w-4 rounded accent-orange-600"
                  />
                  <span>
                    {field.label}
                    {field.isRequired && <span className="ml-0.5 text-rose-500">*</span>}
                  </span>
                </label>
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
                    required={field.isRequired}
                    placeholder={field.placeholder || ''}
                    value={String(val || '')}
                    onChange={(e) => setValues((prev) => ({ ...prev, [field.fieldKey]: e.target.value }))}
                    className={`${inputClass} resize-y`}
                  />
                ) : field.fieldType === 'select' ? (
                  <select
                    required={field.isRequired}
                    value={String(val || '')}
                    onChange={(e) => setValues((prev) => ({ ...prev, [field.fieldKey]: e.target.value }))}
                    className={inputClass}
                  >
                    <option value="">{field.placeholder || '-- Chọn --'}</option>
                    {(field.options || []).map((opt) => (
                      <option key={opt.value} value={opt.value}>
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
                    required={field.isRequired}
                    placeholder={field.placeholder || ''}
                    value={String(val || '')}
                    onChange={(e) => setValues((prev) => ({ ...prev, [field.fieldKey]: e.target.value }))}
                    className={inputClass}
                  />
                )}

                {field.helpText && <p className="text-[11px] text-slate-400">{field.helpText}</p>}
              </div>
            );
          })}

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
