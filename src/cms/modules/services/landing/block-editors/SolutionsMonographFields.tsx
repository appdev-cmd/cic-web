'use client';

import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  SECTOR_CAD_MARKS,
  type SectorCadMark,
  type SolutionsGroupBlock,
  workbenchSheetSchema,
} from '@/features/services/domain/serviceLandingContract';

type SolutionItem = SolutionsGroupBlock['items'][number];

const inputCls =
  'w-full px-3 py-2 text-sm rounded-[8px] border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500';
const labelCls = 'block text-xs font-semibold text-slate-700 mb-1';

export function SolutionsBlockExtraFields({
  block,
  onChange,
}: {
  block: SolutionsGroupBlock;
  onChange: (next: SolutionsGroupBlock) => void;
}) {
  if (block.displayMode === 'workbench') {
    return (
      <div className="space-y-3 border-t border-slate-200 pt-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Mã tham chiếu góc phải (specCode)</label>
            <input
              type="text"
              value={block.specCode ?? ''}
              onChange={(e) => onChange({ ...block, specCode: e.target.value })}
              placeholder="SPEC / 01 → 06"
              className={`${inputCls} font-mono text-xs`}
            />
          </div>
        </div>
        <div>
          <label className={labelCls}>Ghi chú chân block (HTML hỗ trợ thẻ &lt;a&gt;)</label>
          <textarea
            rows={2}
            value={block.footnoteHtml ?? ''}
            onChange={(e) => onChange({ ...block, footnoteHtml: e.target.value })}
            className={`${inputCls} font-mono text-xs`}
          />
        </div>
      </div>
    );
  }

  if (block.displayMode === 'editorial_faq') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-slate-200 pt-3">
        <div>
          <label className={labelCls}>Nhãn liên kết cột trái (jumpLabel)</label>
          <input
            type="text"
            value={block.jumpLabel ?? ''}
            onChange={(e) => onChange({ ...block, jumpLabel: e.target.value })}
            placeholder="Đặt lịch trao đổi với chuyên gia →"
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Đường dẫn liên kết (jumpHref)</label>
          <input
            type="text"
            value={block.jumpHref ?? ''}
            onChange={(e) => onChange({ ...block, jumpHref: e.target.value })}
            placeholder="#lien-he"
            className={`${inputCls} font-mono text-xs`}
          />
        </div>
      </div>
    );
  }

  return null;
}

export function SolutionsItemMonographFields({
  block,
  item,
  onUpdate,
}: {
  block: SolutionsGroupBlock;
  item: SolutionItem;
  onUpdate: (patch: Partial<SolutionItem>) => void;
}) {
  const [sheetError, setSheetError] = useState<string | null>(null);
  const deliverables = item.deliverables ?? [];

  if (block.displayMode === 'grid' && block.gridVariant === 'matrix_2x2') {
    return (
      <div className="space-y-3 border-t border-slate-200 pt-3">
        <div>
          <label className={labelCls}>Biểu tượng CAD hình học</label>
          <select
            value={item.cadMark ?? 'investor'}
            onChange={(e) => onUpdate({ cadMark: e.target.value as SectorCadMark })}
            className={inputCls}
          >
            {SECTOR_CAD_MARKS.map((mark) => (
              <option key={mark} value={mark}>
                {mark}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className={labelCls}>Nhãn cột trái (VD: Bài toán thực tế)</label>
            <input
              type="text"
              value={item.challengeLabel ?? ''}
              onChange={(e) => onUpdate({ challengeLabel: e.target.value })}
              className={inputCls}
            />
            <textarea
              rows={2}
              placeholder="Mô tả bài toán thực tế"
              value={item.challengeText ?? ''}
              onChange={(e) => onUpdate({ challengeText: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="space-y-1.5">
            <label className={labelCls}>Nhãn cột phải (VD: Trọng tâm CIC)</label>
            <input
              type="text"
              value={item.focusLabel ?? ''}
              onChange={(e) => onUpdate({ focusLabel: e.target.value })}
              className={inputCls}
            />
            <textarea
              rows={2}
              placeholder="Mô tả trọng tâm giải quyết của CIC"
              value={item.focusText ?? ''}
              onChange={(e) => onUpdate({ focusText: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>
      </div>
    );
  }

  if (block.displayMode !== 'workbench') return null;

  return (
    <div className="space-y-3 border-t border-slate-200 pt-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Tên ngắn trên thanh Tab</label>
          <input
            type="text"
            value={item.tabShortTitle ?? ''}
            onChange={(e) => onUpdate({ tabShortTitle: e.target.value })}
            placeholder="VD: Quy chế & SOP"
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Tiêu đề mục hồ sơ bàn giao</label>
          <input
            type="text"
            value={item.deliverablesHeading ?? ''}
            onChange={(e) => onUpdate({ deliverablesHeading: e.target.value })}
            placeholder="Hồ sơ bàn giao"
            className={inputCls}
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className={labelCls}>Danh sách mã bàn giao (DOC-01, SYS-01, LINK...)</label>
        {deliverables.map((doc, dIdx) => (
          <div key={dIdx} className="grid grid-cols-[80px_1fr_1fr_auto] gap-2 items-center">
            <input
              type="text"
              placeholder="DOC-01"
              value={doc.code}
              onChange={(e) =>
                onUpdate({
                  deliverables: deliverables.map((d, i) =>
                    i === dIdx ? { ...d, code: e.target.value } : d,
                  ),
                })
              }
              className={`${inputCls} font-mono text-xs`}
            />
            <input
              type="text"
              placeholder="Mô tả tài liệu"
              value={doc.text}
              onChange={(e) =>
                onUpdate({
                  deliverables: deliverables.map((d, i) =>
                    i === dIdx ? { ...d, text: e.target.value } : d,
                  ),
                })
              }
              className={inputCls}
            />
            <input
              type="text"
              placeholder="URL (tuỳ chọn)"
              value={doc.href ?? ''}
              onChange={(e) =>
                onUpdate({
                  deliverables: deliverables.map((d, i) =>
                    i === dIdx ? { ...d, href: e.target.value } : d,
                  ),
                })
              }
              className={`${inputCls} font-mono text-xs`}
            />
            <button
              type="button"
              onClick={() =>
                onUpdate({ deliverables: deliverables.filter((_, i) => i !== dIdx) })
              }
              aria-label="Xóa dòng"
              className="p-2 rounded-[8px] border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onUpdate({
              deliverables: [
                ...deliverables,
                { code: `DOC-0${deliverables.length + 1}`, text: '', href: '' },
              ],
            })
          }
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-orange-200 bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 cursor-pointer"
        >
          <Plus size={14} /> Thêm hồ sơ bàn giao
        </button>
      </div>

      <div>
        <label className={labelCls}>
          Cấu hình sơ đồ / bảng kỹ thuật bên phải (JSON — ruler | raci | data_bus | pipeline | dual_ledger)
        </label>
        <textarea
          rows={5}
          defaultValue={item.workbenchSheet ? JSON.stringify(item.workbenchSheet, null, 2) : ''}
          onBlur={(e) => {
            const raw = e.target.value.trim();
            if (!raw) {
              setSheetError(null);
              onUpdate({ workbenchSheet: undefined });
              return;
            }
            try {
              const parsed = workbenchSheetSchema.safeParse(JSON.parse(raw));
              if (!parsed.success) {
                setSheetError('Cấu trúc JSON sơ đồ chưa đúng schema.');
                return;
              }
              setSheetError(null);
              onUpdate({ workbenchSheet: parsed.data });
            } catch {
              setSheetError('JSON không hợp lệ.');
            }
          }}
          className={`${inputCls} font-mono text-[11px]`}
        />
        {sheetError && <p className="mt-1 text-xs font-medium text-red-600">{sheetError}</p>}
      </div>
    </div>
  );
}
