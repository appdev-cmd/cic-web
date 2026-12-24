'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ContactPageLocaleText } from '@/features/contact/domain/contactPageConfig';

interface ContactPageListsEditorProps {
  value: ContactPageLocaleText;
  disabled: boolean;
  onUpdate: (patch: Partial<ContactPageLocaleText>) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 disabled:bg-slate-50 disabled:text-slate-400';

export function ContactPageListsEditor({
  value,
  disabled,
  onUpdate,
}: ContactPageListsEditorProps) {
  return (
    <div className="space-y-6">
      {/* Trust points */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Điểm nhấn tin cậy dưới mô tả Hero ({value.trustPoints.length}/4)
          </h3>
          <button
            type="button"
            disabled={disabled || value.trustPoints.length >= 4}
            onClick={() =>
              onUpdate({ trustPoints: [...value.trustPoints, { prefix: '', label: 'Điểm nổi bật mới' }] })
            }
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Thêm
          </button>
        </div>
        <div className="space-y-2">
          {value.trustPoints.map((pt, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-[190px_1fr_auto] gap-2 items-center">
              <input
                type="text"
                disabled={disabled}
                placeholder="Tiền tố (vd: Từ 1990)"
                value={pt.prefix}
                onChange={(e) => {
                  const next = value.trustPoints.map((item, i) =>
                    i === idx ? { ...item, prefix: e.target.value } : item,
                  );
                  onUpdate({ trustPoints: next });
                }}
                className={inputCls}
              />
              <input
                type="text"
                disabled={disabled}
                placeholder="Nội dung"
                value={pt.label}
                onChange={(e) => {
                  const next = value.trustPoints.map((item, i) =>
                    i === idx ? { ...item, label: e.target.value } : item,
                  );
                  onUpdate({ trustPoints: next });
                }}
                className={inputCls}
              />
              <button
                type="button"
                disabled={disabled}
                aria-label="Xóa điểm nhấn"
                onClick={() =>
                  onUpdate({ trustPoints: value.trustPoints.filter((_, i) => i !== idx) })
                }
                className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Topic pills */}
      <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Danh sách pill nhu cầu trong Form ({value.topics.length}/8)
          </h3>
          <button
            type="button"
            disabled={disabled || value.topics.length >= 8}
            onClick={() =>
              onUpdate({
                topics: [
                  ...value.topics,
                  { key: `topic_${value.topics.length + 1}`, label: 'Nhu cầu mới' },
                ],
              })
            }
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Thêm pill
          </button>
        </div>
        <div className="space-y-2">
          {value.topics.map((topic, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-[180px_1fr_auto] gap-2 items-center">
              <input
                type="text"
                disabled={disabled}
                placeholder="Mã (vd: quote)"
                value={topic.key}
                onChange={(e) => {
                  const next = value.topics.map((item, i) =>
                    i === idx ? { ...item, key: e.target.value } : item,
                  );
                  onUpdate({ topics: next });
                }}
                className={inputCls}
              />
              <input
                type="text"
                disabled={disabled}
                placeholder="Nhãn hiển thị"
                value={topic.label}
                onChange={(e) => {
                  const next = value.topics.map((item, i) =>
                    i === idx ? { ...item, label: e.target.value } : item,
                  );
                  onUpdate({ topics: next });
                }}
                className={inputCls}
              />
              <button
                type="button"
                disabled={disabled || value.topics.length <= 1}
                aria-label="Xóa pill"
                onClick={() =>
                  onUpdate({ topics: value.topics.filter((_, i) => i !== idx) })
                }
                className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Intent cards */}
      <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Ô chọn nhanh nhu cầu trên Hero ({value.intentCards.length}/6)
          </h3>
          <button
            type="button"
            disabled={disabled || value.intentCards.length >= 6}
            onClick={() =>
              onUpdate({
                intentCards: [
                  ...value.intentCards,
                  {
                    topicKey: value.topics[0]?.key || 'solution',
                    title: 'Nhu cầu mới',
                    description: 'Mô tả ngắn',
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Thêm ô
          </button>
        </div>
        <div className="space-y-2.5">
          {value.intentCards.map((card, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 md:grid-cols-[210px_1fr_1.3fr_auto] gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 items-center"
            >
              <select
                disabled={disabled}
                value={card.topicKey}
                onChange={(e) => {
                  const next = value.intentCards.map((item, i) =>
                    i === idx ? { ...item, topicKey: e.target.value } : item,
                  );
                  onUpdate({ intentCards: next });
                }}
                className={inputCls}
                aria-label="Liên kết pill nhu cầu"
              >
                {value.topics.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label} ({t.key})
                  </option>
                ))}
              </select>
              <input
                type="text"
                disabled={disabled}
                placeholder="Tiêu đề ô"
                value={card.title}
                onChange={(e) => {
                  const next = value.intentCards.map((item, i) =>
                    i === idx ? { ...item, title: e.target.value } : item,
                  );
                  onUpdate({ intentCards: next });
                }}
                className={inputCls}
              />
              <input
                type="text"
                disabled={disabled}
                placeholder="Mô tả ngắn"
                value={card.description}
                onChange={(e) => {
                  const next = value.intentCards.map((item, i) =>
                    i === idx ? { ...item, description: e.target.value } : item,
                  );
                  onUpdate({ intentCards: next });
                }}
                className={inputCls}
              />
              <button
                type="button"
                disabled={disabled || value.intentCards.length <= 1}
                aria-label="Xóa ô nhu cầu"
                onClick={() =>
                  onUpdate({ intentCards: value.intentCards.filter((_, i) => i !== idx) })
                }
                className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
