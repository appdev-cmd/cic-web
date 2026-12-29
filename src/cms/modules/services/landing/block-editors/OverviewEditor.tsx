'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { OverviewHighlightsBlock } from '@/features/services/domain/serviceLandingContract';
import { DiagnosticLedgerFields } from './MonographBlockEditorFields';

interface Props {
  block: OverviewHighlightsBlock;
  onChange: (next: OverviewHighlightsBlock) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-[8px] border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500';
const labelCls = 'block text-xs font-semibold text-slate-700 mb-1';

export function OverviewEditor({ block, onChange }: Props) {
  const highlights = block.highlights ?? [];

  const updateHighlight = (idx: number, val: string) => {
    const next = [...highlights];
    next[idx] = val;
    onChange({ ...block, highlights: next });
  };

  return (
    <div className="space-y-4">
      <div>
        <label className={labelCls}>Nội dung giới thiệu (hỗ trợ HTML cơ bản như &lt;p&gt;, &lt;strong&gt;)</label>
        <textarea
          rows={5}
          value={block.introHtml}
          onChange={(e) => onChange({ ...block, introHtml: e.target.value })}
          className={`${inputCls} font-mono text-xs`}
        />
      </div>

      <div className="border-t border-slate-200 pt-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-orange-700">
            Cột phải — Chế độ Giá trị cốt lõi (Highlights)
          </h4>
          <select
            aria-label="Kiểu khung tổng quan"
            value={block.panelStyle ?? 'dark'}
            onChange={(e) =>
              onChange({
                ...block,
                panelStyle: e.target.value as OverviewHighlightsBlock['panelStyle'],
              })
            }
            className="px-2.5 py-1.5 text-xs rounded-[8px] border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
          >
            <option value="dark">Hộp xám sáng viền đỉnh cam (BIM / Đơn giá)</option>
            <option value="soft">Hộp màu nhạt (Điện gió)</option>
            <option value="editorial">Biên tập vạch nhấn dọc (Bền vững)</option>
            <option value="diagnostic_ledger">Sổ chẩn đoán &amp; so sánh trình tự (Monograph)</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Tiêu đề hộp giá trị</label>
          <input
            type="text"
            value={block.highlightsTitle}
            onChange={(e) => onChange({ ...block, highlightsTitle: e.target.value })}
            placeholder="VD: GIÁ TRỊ TRIỂN KHAI"
            className={inputCls}
          />
        </div>
        <div className="space-y-2">
          {highlights.map((item, idx) => (
            <div key={idx} className="flex gap-2 items-start">
              <input
                type="text"
                value={item}
                onChange={(e) => updateHighlight(idx, e.target.value)}
                className={inputCls}
              />
              <button
                type="button"
                onClick={() =>
                  onChange({ ...block, highlights: highlights.filter((_, i) => i !== idx) })
                }
                aria-label="Xóa dòng"
                className="p-2 rounded-[8px] border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => onChange({ ...block, highlights: [...highlights, ''] })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-orange-200 bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 cursor-pointer"
          >
            <Plus size={14} /> Thêm ý nổi bật
          </button>
        </div>
      </div>

      <div className="border-t border-slate-200 pt-4 space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-orange-700">
          Hoặc Cột phải — Con số lớn (nếu điền sẽ ưu tiên hiển thị thay Hộp giá trị)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Con số nổi bật</label>
            <input
              type="text"
              value={block.statValue}
              onChange={(e) => onChange({ ...block, statValue: e.target.value })}
              placeholder="VD: 35+"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Chú thích con số</label>
            <input
              type="text"
              value={block.statCaption}
              onChange={(e) => onChange({ ...block, statCaption: e.target.value })}
              placeholder="VD: Năm kinh nghiệm..."
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Nhãn liên kết phụ</label>
            <input
              type="text"
              value={block.statLinkLabel}
              onChange={(e) => onChange({ ...block, statLinkLabel: e.target.value })}
              placeholder="VD: Xem năng lực chứng chỉ"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Đường dẫn liên kết phụ</label>
            <input
              type="text"
              value={block.statLinkHref}
              onChange={(e) => onChange({ ...block, statLinkHref: e.target.value })}
              placeholder="VD: #nang-luc"
              className={inputCls}
            />
          </div>
        </div>
      </div>

      {block.panelStyle === 'diagnostic_ledger' && (
        <DiagnosticLedgerFields block={block} onChange={onChange} />
      )}
    </div>
  );
}
