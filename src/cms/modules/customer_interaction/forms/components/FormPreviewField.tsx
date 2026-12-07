import React from 'react';
import type { FormField } from '../types';

interface FormPreviewFieldProps {
  field: FormField;
  idPrefix: string;
}

export const FormPreviewField: React.FC<FormPreviewFieldProps> = ({ field, idPrefix }) => {
  const hasOptions = Array.isArray(field.options) && field.options.length > 0;
  const inputClass =
    'w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500';

  if (field.fieldType === 'consent' || (field.fieldType === 'checkbox' && !hasOptions)) {
    return (
      <div className="space-y-1">
        <label className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" className="mt-0.5 h-4 w-4 rounded accent-orange-600" />
          <span>
            {field.label} {field.isRequired && <span className="text-red-500">*</span>}
          </span>
        </label>
        {field.helpText && <p className="text-[10px] text-slate-400">{field.helpText}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
        {field.label} {field.isRequired && <span className="text-red-500">*</span>}
      </label>

      {field.fieldType === 'textarea' ? (
        <textarea placeholder={field.placeholder} rows={3} className={inputClass} />
      ) : field.fieldType === 'select' ? (
        <select className={inputClass} defaultValue="">
          <option value="">{field.placeholder || '-- Chọn --'}</option>
          {(field.options || []).map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : field.fieldType === 'radio' && hasOptions ? (
        <div className="space-y-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 p-2.5">
          {(field.options || []).map((opt) => (
            <label key={opt.value} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="radio"
                name={`${idPrefix}_${field.id}`}
                value={opt.value}
                className="h-3.5 w-3.5 accent-orange-600"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      ) : field.fieldType === 'checkbox' && hasOptions ? (
        <div className="space-y-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 p-2.5">
          {(field.options || []).map((opt) => (
            <label key={opt.value} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" className="h-3.5 w-3.5 rounded accent-orange-600" />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      ) : (
        <input
          type={
            field.fieldType === 'phone'
              ? 'tel'
              : field.fieldType === 'email'
              ? 'email'
              : field.fieldType === 'date'
              ? 'date'
              : 'text'
          }
          placeholder={field.placeholder}
          className={inputClass}
        />
      )}

      {field.helpText && <p className="text-[10px] text-slate-400">{field.helpText}</p>}
    </div>
  );
};
