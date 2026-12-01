'use client';

import React from 'react';
import { Search } from 'lucide-react';
import { AiMagicWand } from '@/features/ai-operator/components/AiMagicWand';

const defaultInputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white';
const defaultLabelClass = 'mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300';

export interface CmsSeoFieldsCardProps {
  id?: string;
  heading?: string;
  descriptionRows?: number;
  seoTitle: string;
  seoKeyword: string;
  seoDescription: string;
  onChangeSeoTitle: (value: string) => void;
  onChangeSeoKeyword: (value: string) => void;
  onChangeSeoDescription: (value: string) => void;
  onAiOptimize?: () => Promise<void>;
  aiDisabled?: boolean;
  aiLabel?: string;
  aiTitle?: string;
}

export const CmsSeoFieldsCard: React.FC<CmsSeoFieldsCardProps> = ({
  id,
  heading = 'Tối ưu hóa SEO',
  descriptionRows = 4,
  seoTitle,
  seoKeyword,
  seoDescription,
  onChangeSeoTitle,
  onChangeSeoKeyword,
  onChangeSeoDescription,
  onAiOptimize,
  aiDisabled = false,
  aiLabel = 'Tối ưu SEO',
  aiTitle = 'Tự động sinh bộ 3 thẻ Title, Description, Keyword chuẩn Google',
}) => (
  <section
    id={id}
    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
  >
    <div className="mb-4 flex items-center justify-between flex-wrap gap-2">
      <div className="flex items-center gap-2 font-black dark:text-white">
        <Search className="h-5 w-5 text-orange-600" />
        {heading}
      </div>
      {onAiOptimize && (
        <AiMagicWand
          label={aiLabel}
          title={aiTitle}
          size="xs"
          disabled={aiDisabled}
          onTrigger={onAiOptimize}
        />
      )}
    </div>
    <div className="space-y-4">
      <div>
        <label className={defaultLabelClass}>Tiêu đề hiển thị trên Google</label>
        <input
          className={defaultInputClass}
          value={seoTitle}
          placeholder="Tiêu đề hiển thị trên kết quả tìm kiếm Google (tối đa 60 ký tự)"
          onChange={(e) => onChangeSeoTitle(e.target.value)}
        />
      </div>
      <div>
        <label className={defaultLabelClass}>Từ khóa tìm kiếm</label>
        <input
          className={defaultInputClass}
          value={seoKeyword}
          placeholder="Từ khóa cách nhau bởi dấu phẩy"
          onChange={(e) => onChangeSeoKeyword(e.target.value)}
        />
      </div>
      <div>
        <label className={defaultLabelClass}>Mô tả hiển thị trên Google</label>
        <textarea
          rows={descriptionRows}
          className={defaultInputClass}
          value={seoDescription}
          placeholder="Mô tả tóm tắt chuẩn SEO (135 - 155 ký tự)"
          onChange={(e) => onChangeSeoDescription(e.target.value)}
        />
      </div>
    </div>
  </section>
);
