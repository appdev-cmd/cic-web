'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { type TimelineStepsBlock } from '@/features/services/domain/serviceLandingContract';
import { createBlockId } from '@/features/services/domain/serviceLandingDefaults';

interface Props {
  block: TimelineStepsBlock;
  onChange: (next: TimelineStepsBlock) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-[8px] border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500';
const labelCls = 'block text-xs font-semibold text-slate-700 mb-1';

export function TimelineEditor({ block, onChange }: Props) {
  const steps = block.steps ?? [];

  return (
    <div className="space-y-4">
      <div>
        <label className={labelCls}>Mô tả mở đầu</label>
        <textarea
          rows={2}
          value={block.description}
          onChange={(e) => onChange({ ...block, description: e.target.value })}
          className={inputCls}
        />
      </div>

      <div className="space-y-3 border-t border-slate-200 pt-3">
        {steps.map((step, idx) => (
          <div key={step.id} className="p-3 rounded-[10px] border border-slate-200 bg-slate-50 space-y-2">
            <div className="grid grid-cols-[80px_1fr_auto] gap-2 items-center">
              <input
                type="text"
                placeholder="01"
                value={step.stepLabel}
                onChange={(e) =>
                  onChange({
                    ...block,
                    steps: steps.map((s, i) => (i === idx ? { ...s, stepLabel: e.target.value } : s)),
                  })
                }
                className={inputCls}
              />
              <input
                type="text"
                placeholder="Tên bước"
                value={step.title}
                onChange={(e) =>
                  onChange({
                    ...block,
                    steps: steps.map((s, i) => (i === idx ? { ...s, title: e.target.value } : s)),
                  })
                }
                className={inputCls}
              />
              <button
                type="button"
                onClick={() => onChange({ ...block, steps: steps.filter((_, i) => i !== idx) })}
                className="p-2 rounded-[8px] border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 size={14} />
              </button>
            </div>
            <textarea
              rows={2}
              placeholder="Mô tả bước thực hiện"
              value={step.description}
              onChange={(e) =>
                onChange({
                  ...block,
                  steps: steps.map((s, i) => (i === idx ? { ...s, description: e.target.value } : s)),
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
              steps: [
                ...steps,
                {
                  id: createBlockId('stp'),
                  stepLabel: String(steps.length + 1).padStart(2, '0'),
                  title: `Bước ${steps.length + 1}`,
                  description: '',
                },
              ],
            })
          }
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-orange-200 bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 cursor-pointer"
        >
          <Plus size={14} /> Thêm bước
        </button>
      </div>
    </div>
  );
}
