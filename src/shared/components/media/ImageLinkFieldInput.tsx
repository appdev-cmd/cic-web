'use client';

import React from 'react';
import { Link2 } from 'lucide-react';
import { resolveSafeImageLink } from '@/shared/lib/imageLink';

interface ImageLinkFieldInputProps {
  label?: string;
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  inputClassName?: string;
  labelClassName?: string;
}

const DEFAULT_INPUT_CLS =
  'w-full rounded-[8px] border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500';
const DEFAULT_LABEL_CLS = 'mb-1 flex items-center gap-1 text-xs font-semibold text-slate-700';

/**
 * Shared CMS input for configuring an optional article/external URL on an image.
 * Validates safety live via `resolveSafeImageLink` (Single Source of Truth).
 */
export function ImageLinkFieldInput({
  label = 'Link bài viết / URL khi ấn ảnh (tùy chọn)',
  value = '',
  onChange,
  placeholder = '/news/..., /projects/... hoặc https://...',
  inputClassName = DEFAULT_INPUT_CLS,
  labelClassName = DEFAULT_LABEL_CLS,
}: ImageLinkFieldInputProps) {
  const trimmed = value.trim();
  const isInvalid = Boolean(trimmed) && !resolveSafeImageLink(trimmed);

  return (
    <div>
      <label className={labelClassName}>
        <Link2 size={12} className="text-orange-600 shrink-0" />
        <span>{label}</span>
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${inputClassName} ${isInvalid ? 'border-red-300 focus:border-red-500' : ''}`}
      />
      {isInvalid ? (
        <p className="mt-1 text-[11px] font-medium text-red-600">
          URL chưa hợp lệ (chỉ chấp nhận đường dẫn nội bộ bắt đầu bằng <code>/</code>,{' '}
          <code>#</code> hoặc <code>https://</code>).
        </p>
      ) : null}
    </div>
  );
}
