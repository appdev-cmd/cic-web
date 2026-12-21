'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  SERVICE_BLOCK_META,
  type ServiceBlockSurface,
  type ServiceLandingBlock,
} from '@/features/services/domain/serviceLandingContract';
import { CmsButton } from '@/shared/ui/cms/CmsButton';
import { ContactCtaEditor } from './block-editors/ContactCtaEditor';
import { FeatureGalleryEditor } from './block-editors/FeatureGalleryEditor';
import { MetricsTableEditor } from './block-editors/MetricsTableEditor';
import { OverviewEditor } from './block-editors/OverviewEditor';
import { ProjectsShowcaseEditor } from './block-editors/ProjectsShowcaseEditor';
import { SolutionsEditor } from './block-editors/SolutionsEditor';
import { TimelineEditor } from './block-editors/TimelineEditor';

interface ServiceBlockEditorModalProps {
  block: ServiceLandingBlock | null;
  onClose: () => void;
  onSave: (updated: ServiceLandingBlock) => void;
  onPickImage: (currentUrl: string, apply: (url: string) => void) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-[8px] border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500';
const labelCls = 'block text-xs font-semibold text-slate-700 mb-1';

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

        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* Common Block Metadata */}
          <div className="p-4 rounded-[10px] border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>ID / Anchor</label>
                <input
                  type="text"
                  value={draft.id}
                  onChange={(e) => setDraft({ ...draft, id: e.target.value })}
                  className={`${inputCls} font-mono text-xs`}
                />
              </div>
              <div>
                <label className={labelCls}>Nhãn mục lục dính (để trống = ẩn)</label>
                <input
                  type="text"
                  value={draft.navLabel}
                  onChange={(e) => setDraft({ ...draft, navLabel: e.target.value })}
                  placeholder="VD: Tổng quan"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Nền section</label>
                <select
                  value={draft.surface}
                  onChange={(e) =>
                    setDraft({ ...draft, surface: e.target.value as ServiceBlockSurface })
                  }
                  className={inputCls}
                >
                  <option value="white">Trắng</option>
                  <option value="soft">Xám/Xanh nhạt</option>
                  <option value="dark">Nền tối (Navy/Green)</option>
                </select>
              </div>
            </div>

            {draft.type !== 'contact_cta' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Eyebrow (nhãn nhỏ phía trên)</label>
                  <input
                    type="text"
                    value={draft.eyebrow}
                    onChange={(e) => setDraft({ ...draft, eyebrow: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Tiêu đề Block</label>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Type-specific editor */}
          {draft.type === 'overview_highlights' && (
            <OverviewEditor block={draft} onChange={setDraft} />
          )}
          {draft.type === 'solutions_group' && (
            <SolutionsEditor block={draft} onChange={setDraft} onPickImage={onPickImage} />
          )}
          {draft.type === 'feature_gallery' && (
            <FeatureGalleryEditor block={draft} onChange={setDraft} onPickImage={onPickImage} />
          )}
          {draft.type === 'timeline_steps' && (
            <TimelineEditor block={draft} onChange={setDraft} />
          )}
          {draft.type === 'metrics_table' && (
            <MetricsTableEditor block={draft} onChange={setDraft} />
          )}
          {draft.type === 'projects_showcase' && (
            <ProjectsShowcaseEditor block={draft} onChange={setDraft} onPickImage={onPickImage} />
          )}
          {draft.type === 'related_products' && (
            <div>
              <label className={labelCls}>Mô tả mở đầu</label>
              <textarea
                rows={3}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className={inputCls}
              />
              <p className="mt-2 text-xs text-slate-500">
                Danh sách phần mềm/sản phẩm được tự động lấy từ mục &ldquo;Sản phẩm liên quan&rdquo; trong tab Thông tin chung.
              </p>
            </div>
          )}
          {draft.type === 'contact_cta' && (
            <ContactCtaEditor block={draft} onChange={setDraft} />
          )}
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
