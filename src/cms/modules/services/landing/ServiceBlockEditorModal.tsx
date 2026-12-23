'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { type ServiceLandingBlock } from '@/features/services/domain/serviceLandingContract';
import { SERVICE_BLOCK_META } from '@/features/services/domain/serviceLandingDefaults';
import { CmsButton } from '@/shared/ui/cms/CmsButton';
import { ServiceBlockFields } from './ServiceBlockFields';

interface ServiceBlockEditorModalProps {
  block: ServiceLandingBlock | null;
  onClose: () => void;
  onSave: (updated: ServiceLandingBlock) => void;
  onPickImage: (currentUrl: string, apply: (url: string) => void) => void;
}

export function ServiceBlockEditorModal({
  block,
  onClose,
  onSave,
  onPickImage,
}: ServiceBlockEditorModalProps) {
  const [draft, setDraft] = useState<ServiceLandingBlock | null>(block);

  useEffect(() => {
    setDraft(block);
  }, [block]);

  if (!block || !draft) return null;

  const meta = SERVICE_BLOCK_META[draft.type];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Chỉnh sửa block ${meta.labelVi}`}
      className="fixed inset-0 z-[70] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] bg-white rounded-[12px] border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <div className="min-w-0">
            <span className="inline-block px-2 py-0.5 rounded-[6px] bg-orange-50 border border-orange-200 text-orange-700 text-[11px] font-bold mb-1">
              {meta.labelVi}
            </span>
            <p className="text-xs text-slate-500">{meta.descVi}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-2 rounded-[8px] border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          <ServiceBlockFields block={draft} onChange={setDraft} onPickImage={onPickImage} />
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
          <CmsButton variant="secondary" onClick={onClose}>
            Hủy
          </CmsButton>
          <CmsButton
            variant="primary"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
          >
            Áp dụng thay đổi
          </CmsButton>
        </div>
      </div>
    </div>
  );
}
