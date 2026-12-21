'use client';

import React from 'react';
import type {
  ServiceBlockSurface,
  ServiceLandingBlock,
} from '@/features/services/domain/serviceLandingContract';
import { ContactCtaEditor } from './block-editors/ContactCtaEditor';
import { FeatureGalleryEditor } from './block-editors/FeatureGalleryEditor';
import { MetricsTableEditor } from './block-editors/MetricsTableEditor';
import { OverviewEditor } from './block-editors/OverviewEditor';
import { ProjectsShowcaseEditor } from './block-editors/ProjectsShowcaseEditor';
import { SolutionsEditor } from './block-editors/SolutionsEditor';
import { TimelineEditor } from './block-editors/TimelineEditor';

interface ServiceBlockFieldsProps {
  block: ServiceLandingBlock;
  onChange: (next: ServiceLandingBlock) => void;
  onPickImage: (currentUrl: string, apply: (url: string) => void) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-[8px] border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500';
const labelCls = 'block text-xs font-semibold text-slate-700 mb-1';

export function ServiceBlockFields({ block, onChange, onPickImage }: ServiceBlockFieldsProps) {
  return (
    <div className="space-y-5">
      {/* Common Block Metadata */}
      <div className="p-4 rounded-[10px] border border-slate-200 bg-slate-50/70 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>ID / Anchor</label>
            <input
              type="text"
              value={block.id}
              onChange={(e) => onChange({ ...block, id: e.target.value })}
              className={`${inputCls} font-mono text-xs`}
            />
          </div>
          <div>
            <label className={labelCls}>Nền section</label>
            <select
              value={block.surface}
              onChange={(e) =>
                onChange({ ...block, surface: e.target.value as ServiceBlockSurface })
              }
              className={inputCls}
            >
              <option value="white">Trắng</option>
              <option value="soft">Xám/Xanh nhạt</option>
              <option value="dark">Nền tối (Navy/Green)</option>
            </select>
          </div>
        </div>

        <div>
          <label className={labelCls}>Nhãn mục lục dính (để trống = ẩn)</label>
          <input
            type="text"
            value={block.navLabel}
            onChange={(e) => onChange({ ...block, navLabel: e.target.value })}
            placeholder="VD: Tổng quan"
            className={inputCls}
          />
        </div>

        {block.type !== 'contact_cta' && (
          <div className="space-y-3">
            <div>
              <label className={labelCls}>Eyebrow (nhãn nhỏ phía trên)</label>
              <input
                type="text"
                value={block.eyebrow}
                onChange={(e) => onChange({ ...block, eyebrow: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Tiêu đề Block</label>
              <input
                type="text"
                value={block.title}
                onChange={(e) => onChange({ ...block, title: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
        )}
      </div>

      {/* Type-specific editor */}
      {block.type === 'overview_highlights' && (
        <OverviewEditor block={block} onChange={onChange} />
      )}
      {block.type === 'solutions_group' && (
        <SolutionsEditor block={block} onChange={onChange} onPickImage={onPickImage} />
      )}
      {block.type === 'feature_gallery' && (
        <FeatureGalleryEditor block={block} onChange={onChange} onPickImage={onPickImage} />
      )}
      {block.type === 'timeline_steps' && (
        <TimelineEditor block={block} onChange={onChange} />
      )}
      {block.type === 'metrics_table' && (
        <MetricsTableEditor block={block} onChange={onChange} />
      )}
      {block.type === 'projects_showcase' && (
        <ProjectsShowcaseEditor block={block} onChange={onChange} onPickImage={onPickImage} />
      )}
      {block.type === 'related_products' && (
        <div>
          <label className={labelCls}>Mô tả mở đầu</label>
          <textarea
            rows={3}
            value={block.description}
            onChange={(e) => onChange({ ...block, description: e.target.value })}
            className={inputCls}
          />
          <p className="mt-2 text-xs text-slate-500">
            Danh sách phần mềm/sản phẩm được tự động lấy từ mục &ldquo;Sản phẩm liên quan&rdquo; trong tab Thông tin chung.
          </p>
        </div>
      )}
      {block.type === 'contact_cta' && (
        <ContactCtaEditor block={block} onChange={onChange} />
      )}
    </div>
  );
}
