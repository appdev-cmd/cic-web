'use client';

import React from 'react';
import {
  CheckCircle2,
  Eye,
  Maximize2,
  Minimize2,
  Monitor,
  Save,
  Smartphone,
} from 'lucide-react';

interface VisualStudioLocaleSwitchProps {
  locale: 'vi' | 'en';
  onChange: (next: 'vi' | 'en') => void;
}

export function VisualStudioLocaleSwitch({
  locale,
  onChange,
}: VisualStudioLocaleSwitchProps) {
  return (
    <div
      className="inline-flex shrink-0 items-center gap-0.5 rounded-[8px] border border-slate-200 bg-slate-100 p-0.5"
      role="group"
      aria-label="Chọn ngôn ngữ Page Builder"
    >
      {(['vi', 'en'] as const).map((lang) => {
        const active = locale === lang;
        return (
          <button
            key={lang}
            type="button"
            onClick={() => onChange(lang)}
            className={`cursor-pointer rounded-[6px] px-2 py-1 text-[11px] font-bold transition-colors ${
              active
                ? 'bg-orange-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:text-orange-600'
            }`}
          >
            {lang.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}

interface VisualStudioViewportSwitchProps {
  viewport: 'desktop' | 'mobile';
  onChange: (next: 'desktop' | 'mobile') => void;
}

export function VisualStudioViewportSwitch({
  viewport,
  onChange,
}: VisualStudioViewportSwitchProps) {
  return (
    <div
      className="inline-flex shrink-0 items-center gap-0.5 rounded-[8px] border border-slate-200 bg-slate-100 p-0.5"
      role="group"
      aria-label="Chọn kích thước màn hình xem trước"
    >
      <button
        type="button"
        onClick={() => onChange('desktop')}
        title="Xem Desktop"
        aria-label="Xem Desktop"
        className={`inline-flex cursor-pointer items-center gap-1 rounded-[6px] px-2 py-1 text-[11px] font-bold transition-colors ${
          viewport === 'desktop'
            ? 'bg-orange-600 text-white shadow-xs'
            : 'bg-white text-slate-600 hover:text-orange-600'
        }`}
      >
        <Monitor size={13} />
        <span className="hidden 2xl:inline">Desktop</span>
      </button>
      <button
        type="button"
        onClick={() => onChange('mobile')}
        title="Xem Mobile"
        aria-label="Xem Mobile"
        className={`inline-flex cursor-pointer items-center gap-1 rounded-[6px] px-2 py-1 text-[11px] font-bold transition-colors ${
          viewport === 'mobile'
            ? 'bg-orange-600 text-white shadow-xs'
            : 'bg-white text-slate-600 hover:text-orange-600'
        }`}
      >
        <Smartphone size={13} />
        <span className="hidden 2xl:inline">Mobile</span>
      </button>
    </div>
  );
}

interface VisualStudioSaveClusterProps {
  isSubmitting?: boolean;
  canEdit?: boolean;
  canPublish?: boolean;
  saveLabel?: string;
  onPreview?: () => void;
  onSave?: () => void;
  onPublish?: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export function VisualStudioSaveCluster({
  isSubmitting = false,
  canEdit = true,
  canPublish = false,
  saveLabel = 'Lưu',
  onPreview,
  onSave,
  onPublish,
  isFullscreen,
  onToggleFullscreen,
}: VisualStudioSaveClusterProps) {
  const showPublish = canPublish && Boolean(onPublish);
  const showSave = canEdit && Boolean(onSave);

  return (
    <div className="inline-flex shrink-0 items-center gap-1.5">
      {onPreview && (
        <button
          type="button"
          onClick={onPreview}
          title="Xem trước trên Website"
          className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition-colors hover:bg-slate-50 hover:text-orange-600"
        >
          <Eye size={13} />
          <span className="hidden xl:inline">Xem trước</span>
        </button>
      )}

      {showSave && (
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onSave}
          className={`inline-flex cursor-pointer items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-[11px] font-bold transition-colors disabled:opacity-50 ${
            showPublish
              ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-orange-600'
              : 'bg-orange-600 text-white shadow-xs hover:bg-orange-700'
          }`}
        >
          <Save size={13} />
          <span>{isSubmitting ? 'Đang lưu...' : saveLabel}</span>
        </button>
      )}

      {showPublish && (
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onPublish}
          className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] bg-orange-600 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-xs transition-colors hover:bg-orange-700 disabled:opacity-50"
        >
          <CheckCircle2 size={13} />
          <span>Xuất bản</span>
        </button>
      )}

      <button
        type="button"
        onClick={onToggleFullscreen}
        title={isFullscreen ? 'Thu gọn về trong form' : 'Mở toàn màn hình'}
        aria-label={isFullscreen ? 'Thu gọn' : 'Toàn màn hình'}
        className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-bold text-slate-700 transition-colors hover:bg-slate-50"
      >
        {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
        <span className="hidden 2xl:inline">{isFullscreen ? 'Thu gọn' : 'Toàn màn hình'}</span>
      </button>
    </div>
  );
}
