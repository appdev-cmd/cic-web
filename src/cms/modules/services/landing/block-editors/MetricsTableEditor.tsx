'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { MetricsTableBlock } from '@/features/services/domain/serviceLandingContract';
import { MonumentalProofFields } from './MonographBlockEditorFields';

interface Props {
  block: MetricsTableBlock;
  onChange: (next: MetricsTableBlock) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-[8px] border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500';
const labelCls = 'block text-xs font-semibold text-slate-700 mb-1';

export function MetricsTableEditor({ block, onChange }: Props) {
  const stats = block.stats ?? [];
  const rows = block.tableRows ?? [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Kiểu hiển thị</label>
          <select
            value={block.displayMode}
            onChange={(e) =>
              onChange({
                ...block,
                displayMode: e.target.value as MetricsTableBlock['displayMode'],
              })
            }
            className={inputCls}
          >
            <option value="table">Bảng dữ liệu / Chứng chỉ</option>
            <option value="stats">3 cột con số nổi bật</option>
            <option value="checklist">Danh sách tiêu chuẩn (2 cột)</option>
            <option value="tags">Danh sách thẻ (VD: Tỉnh thành)</option>
            <option value="monumental_proof">Con số lớn &amp; bảng hệ sinh thái (Monograph)</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Mô tả mở đầu</label>
          <input
            type="text"
            value={block.description}
            onChange={(e) => onChange({ ...block, description: e.target.value })}
            className={inputCls}
          />
        </div>
      </div>

      {block.displayMode === 'table' && (
        <div className="space-y-3 border-t border-slate-200 pt-3">
          <div>
            <label className={labelCls}>Chú thích bảng</label>
            <input
              type="text"
              value={block.tableCaption}
              onChange={(e) => onChange({ ...block, tableCaption: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Tiêu đề cột (ngăn cách bằng dấu |)</label>
            <input
              type="text"
              value={(block.tableHeaders ?? []).join(' | ')}
              onChange={(e) =>
                onChange({
                  ...block,
                  tableHeaders: e.target.value.split('|').map((s) => s.trim()),
                })
              }
              placeholder="Số chứng chỉ | Cơ quan cấp | Lĩnh vực"
              className={inputCls}
            />
          </div>
          <div className="space-y-2">
            <label className={labelCls}>Các dòng dữ liệu (các ô ngăn cách bằng dấu |)</label>
            {rows.map((row, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  type="text"
                  value={row.join(' | ')}
                  onChange={(e) =>
                    onChange({
                      ...block,
                      tableRows: rows.map((r, i) =>
                        i === idx ? e.target.value.split('|').map((s) => s.trim()) : r,
                      ),
                    })
                  }
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => onChange({ ...block, tableRows: rows.filter((_, i) => i !== idx) })}
                  className="p-2 rounded-[8px] border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => onChange({ ...block, tableRows: [...rows, ['', '', '']] })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-orange-200 bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 cursor-pointer"
            >
              <Plus size={14} /> Thêm dòng
            </button>
          </div>
        </div>
      )}

      {block.displayMode === 'stats' && (
        <div className="space-y-2.5 border-t border-slate-200 pt-3">
          {stats.map((st, idx) => (
            <div key={idx} className="grid grid-cols-[140px_1fr_auto] gap-2">
              <input
                type="text"
                placeholder="VD: 12+ tháng"
                value={st.value}
                onChange={(e) =>
                  onChange({
                    ...block,
                    stats: stats.map((s, i) => (i === idx ? { ...s, value: e.target.value } : s)),
                  })
                }
                className={inputCls}
              />
              <input
                type="text"
                placeholder="Nhãn mô tả"
                value={st.label}
                onChange={(e) =>
                  onChange({
                    ...block,
                    stats: stats.map((s, i) => (i === idx ? { ...s, label: e.target.value } : s)),
                  })
                }
                className={inputCls}
              />
              <button
                type="button"
                onClick={() => onChange({ ...block, stats: stats.filter((_, i) => i !== idx) })}
                className="p-2 rounded-[8px] border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => onChange({ ...block, stats: [...stats, { value: '', label: '' }] })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-orange-200 bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 cursor-pointer"
          >
            <Plus size={14} /> Thêm chỉ số
          </button>
        </div>
      )}

      {block.displayMode === 'checklist' && (
        <div className="space-y-2.5 border-t border-slate-200 pt-3">
          {(block.checklist ?? []).map((item, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-[1fr_1.6fr_auto] gap-2 items-start">
              <input
                type="text"
                placeholder="Tên tiêu chuẩn"
                value={item.title}
                onChange={(e) =>
                  onChange({
                    ...block,
                    checklist: (block.checklist ?? []).map((it, i) =>
                      i === idx ? { ...it, title: e.target.value } : it,
                    ),
                  })
                }
                className={inputCls}
              />
              <input
                type="text"
                placeholder="Mô tả chi tiết"
                value={item.text}
                onChange={(e) =>
                  onChange({
                    ...block,
                    checklist: (block.checklist ?? []).map((it, i) =>
                      i === idx ? { ...it, text: e.target.value } : it,
                    ),
                  })
                }
                className={inputCls}
              />
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...block,
                    checklist: (block.checklist ?? []).filter((_, i) => i !== idx),
                  })
                }
                className="p-2 rounded-[8px] border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              onChange({
                ...block,
                checklist: [...(block.checklist ?? []), { title: '', text: '' }],
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-orange-200 bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 cursor-pointer"
          >
            <Plus size={14} /> Thêm tiêu chuẩn
          </button>
        </div>
      )}

      {block.displayMode === 'tags' && (
        <div className="border-t border-slate-200 pt-3">
          <label className={labelCls}>Danh sách thẻ (ngăn cách bằng dấu phẩy)</label>
          <textarea
            rows={3}
            value={(block.tags ?? []).join(', ')}
            onChange={(e) =>
              onChange({
                ...block,
                tags: e.target.value
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            placeholder="Sơn La, Điện Biên, Hà Nội, TP.HCM..."
            className={inputCls}
          />
        </div>
      )}

      {block.displayMode === 'monumental_proof' && (
        <MonumentalProofFields block={block} onChange={onChange} />
      )}

      <div>
        <label className={labelCls}>Ghi chú chân block (tuỳ chọn)</label>
        <input
          type="text"
          value={block.footnote}
          onChange={(e) => onChange({ ...block, footnote: e.target.value })}
          className={inputCls}
        />
      </div>
    </div>
  );
}
