'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { RuntimeEmbeddedForm } from './RuntimeEmbeddedForm';

interface RuntimeCtaFormModalProps {
  formId: string;
  title: string;
  ctaId?: string;
  workspace?: 'vi' | 'en';
  onClose: () => void;
}

export const RuntimeCtaFormModal: React.FC<RuntimeCtaFormModalProps> = ({
  formId,
  title,
  ctaId,
  workspace = 'vi',
  onClose,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button type="button" className="absolute inset-0 cursor-default" onClick={onClose} aria-label="Đóng" />
      <div className="relative z-10 max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <h3 className="text-base font-extrabold text-slate-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <RuntimeEmbeddedForm
          formCodeOrId={formId}
          workspace={workspace}
          sourceType="cta_modal_form"
          ctaId={ctaId}
          compact
        />
      </div>
    </div>
  );
};
