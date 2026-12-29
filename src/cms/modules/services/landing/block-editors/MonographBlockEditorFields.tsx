'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type {
  MetricsTableBlock,
  OverviewHighlightsBlock,
} from '@/features/services/domain/serviceLandingContract';

const inputCls =
  'w-full px-3 py-2 text-sm rounded-[8px] border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500';
const labelCls = 'block text-xs font-semibold text-slate-700 mb-1';

export function DiagnosticLedgerFields({
  block,
  onChange,
}: {
  block: OverviewHighlightsBlock;
  onChange: (next: OverviewHighlightsBlock) => void;
}) {
  const seq = block.sequenceCompare ?? {
    badLabel: '',
    badSteps: [],
    goodLabel: '',
    goodSteps: [],
  };
  const items = block.diagnosticItems ?? [];

  return (
    <div className="space-y-4 border-t border-slate-200 pt-4">
      <div className="p-3.5 rounded-[10px] border border-slate-200 bg-slate-50 space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-orange-700">
          Bảng so sánh trình tự (Sequence Compare)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className={labelCls}>Nhãn lối làm cũ</label>
            <input
              type="text"
              value={seq.badLabel}
              onChange={(e) =>
                onChange({ ...block, sequenceCompare: { ...seq, badLabel: e.target.value } })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Các bước (ngăn cách bằng dấu |)</label>
            <input
              type="text"
              value={seq.badSteps.join(' | ')}
              onChange={(e) =>
                onChange({
                  ...block,
                  sequenceCompare: {
                    ...seq,
                    badSteps: e.target.value
                      .split('|')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  },
                })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Nhãn phương pháp CIC</label>
            <input
              type="text"
              value={seq.goodLabel}
              onChange={(e) =>
                onChange({ ...block, sequenceCompare: { ...seq, goodLabel: e.target.value } })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Các bước CIC (ngăn cách bằng dấu |)</label>
            <input
              type="text"
              value={seq.goodSteps.join(' | ')}
              onChange={(e) =>
                onChange({
                  ...block,
                  sequenceCompare: {
                    ...seq,
                    goodSteps: e.target.value
                      .split('|')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  },
                })
              }
              className={inputCls}
            />
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-orange-700">
          Danh sách dòng chẩn đoán (cột phải)
        </h4>
        {items.map((item, idx) => (
          <div
            key={idx}
            className="p-3 rounded-[10px] border border-slate-200 bg-slate-50 space-y-2"
          >
            <div className="grid grid-cols-[1fr_140px_auto] gap-2 items-center">
              <input
                type="text"
                placeholder="Tiêu đề điểm nghẽn"
                value={item.title}
                onChange={(e) =>
                  onChange({
                    ...block,
                    diagnosticItems: items.map((it, i) =>
                      i === idx ? { ...it, title: e.target.value } : it,
                    ),
                  })
                }
                className={inputCls}
              />
              <input
                type="text"
                placeholder="Nhãn nhấn (VD: Gốc rễ:)"
                value={item.leadLabel}
                onChange={(e) =>
                  onChange({
                    ...block,
                    diagnosticItems: items.map((it, i) =>
                      i === idx ? { ...it, leadLabel: e.target.value } : it,
                    ),
                  })
                }
                className={inputCls}
              />
              <button
                type="button"
                onClick={() =>
                  onChange({ ...block, diagnosticItems: items.filter((_, i) => i !== idx) })
                }
                aria-label="Xóa dòng"
                className="p-2 rounded-[8px] border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 size={14} />
              </button>
            </div>
            <textarea
              rows={2}
              placeholder="Mô tả chẩn đoán"
              value={item.description}
              onChange={(e) =>
                onChange({
                  ...block,
                  diagnosticItems: items.map((it, i) =>
                    i === idx ? { ...it, description: e.target.value } : it,
                  ),
                })
              }
              className={inputCls}
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onChange({
              ...block,
              diagnosticItems: [...items, { title: '', leadLabel: '', description: '' }],
            })
          }
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-orange-200 bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 cursor-pointer"
        >
          <Plus size={14} /> Thêm dòng chẩn đoán
        </button>
      </div>
    </div>
  );
}

export function MonumentalProofFields({
  block,
  onChange,
}: {
  block: MetricsTableBlock;
  onChange: (next: MetricsTableBlock) => void;
}) {
  const proofMetrics = block.proofMetrics ?? [];
  const ecoRows = block.ecosystemRows ?? [];

  return (
    <div className="space-y-4 border-t border-slate-200 pt-3">
      <div className="space-y-2.5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-orange-700">
          Dải con số chứng minh cỡ lớn (khuyến nghị 4 ô)
        </h4>
        {proofMetrics.map((m, idx) => (
          <div key={idx} className="p-3 rounded-[10px] border border-slate-200 bg-slate-50 space-y-2">
            <div className="grid grid-cols-[120px_100px_1fr_auto] gap-2 items-center">
              <input
                type="text"
                placeholder="100"
                value={m.valueMain}
                onChange={(e) =>
                  onChange({
                    ...block,
                    proofMetrics: proofMetrics.map((it, i) =>
                      i === idx ? { ...it, valueMain: e.target.value } : it,
                    ),
                  })
                }
                className={inputCls}
              />
              <input
                type="text"
                placeholder="+ / lớp"
                value={m.valueSuffix}
                onChange={(e) =>
                  onChange({
                    ...block,
                    proofMetrics: proofMetrics.map((it, i) =>
                      i === idx ? { ...it, valueSuffix: e.target.value } : it,
                    ),
                  })
                }
                className={inputCls}
              />
              <input
                type="text"
                placeholder="Mô tả ngắn"
                value={m.description}
                onChange={(e) =>
                  onChange({
                    ...block,
                    proofMetrics: proofMetrics.map((it, i) =>
                      i === idx ? { ...it, description: e.target.value } : it,
                    ),
                  })
                }
                className={inputCls}
              />
              <button
                type="button"
                onClick={() =>
                  onChange({ ...block, proofMetrics: proofMetrics.filter((_, i) => i !== idx) })
                }
                aria-label="Xóa chỉ số"
                className="p-2 rounded-[8px] border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onChange({
              ...block,
              proofMetrics: [...proofMetrics, { valueMain: '', valueSuffix: '', description: '' }],
            })
          }
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-orange-200 bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 cursor-pointer"
        >
          <Plus size={14} /> Thêm con số
        </button>
      </div>

      <div className="space-y-2.5 border-t border-slate-200 pt-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-orange-700">
          Bảng hệ sinh thái ngăn cách bằng dấu /
        </h4>
        {ecoRows.map((row, idx) => (
          <div key={idx} className="p-3 rounded-[10px] border border-slate-200 bg-slate-50 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 items-center">
              <input
                type="text"
                placeholder="Tiêu đề dòng"
                value={row.title}
                onChange={(e) =>
                  onChange({
                    ...block,
                    ecosystemRows: ecoRows.map((r, i) =>
                      i === idx ? { ...r, title: e.target.value } : r,
                    ),
                  })
                }
                className={inputCls}
              />
              <input
                type="text"
                placeholder="Phụ đề"
                value={row.subtitle}
                onChange={(e) =>
                  onChange({
                    ...block,
                    ecosystemRows: ecoRows.map((r, i) =>
                      i === idx ? { ...r, subtitle: e.target.value } : r,
                    ),
                  })
                }
                className={inputCls}
              />
              <button
                type="button"
                onClick={() =>
                  onChange({ ...block, ecosystemRows: ecoRows.filter((_, i) => i !== idx) })
                }
                aria-label="Xóa dòng"
                className="p-2 rounded-[8px] border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 size={14} />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                placeholder="Các mục ngăn cách dấu phẩy (VD: PMS-ABCD, enjiCAD)"
                value={row.items.join(', ')}
                onChange={(e) =>
                  onChange({
                    ...block,
                    ecosystemRows: ecoRows.map((r, i) =>
                      i === idx
                        ? {
                            ...r,
                            items: e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          }
                        : r,
                    ),
                  })
                }
                className={`${inputCls} flex-1 min-w-[200px]`}
              />
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={Boolean(row.highlight)}
                  onChange={(e) =>
                    onChange({
                      ...block,
                      ecosystemRows: ecoRows.map((r, i) =>
                        i === idx ? { ...r, highlight: e.target.checked } : r,
                      ),
                    })
                  }
                  className="rounded border-slate-300 text-orange-600"
                />
                Nhấn cam
              </label>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onChange({
              ...block,
              ecosystemRows: [
                ...ecoRows,
                { title: '', subtitle: '', highlight: false, items: [] },
              ],
            })
          }
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-orange-200 bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 cursor-pointer"
        >
          <Plus size={14} /> Thêm dòng hệ sinh thái
        </button>
      </div>
    </div>
  );
}
