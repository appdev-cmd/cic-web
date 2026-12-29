'use client';

import React from 'react';
import type { ContactCtaBlock } from '@/features/services/domain/serviceLandingContract';

interface Props {
  block: ContactCtaBlock;
  onChange: (next: ContactCtaBlock) => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-[8px] border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500';
const labelCls = 'block text-xs font-semibold text-slate-700 mb-1';

export function ContactCtaEditor({ block, onChange }: Props) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Tiêu đề dòng 1</label>
          <input
            type="text"
            value={block.titleLine1}
            onChange={(e) => onChange({ ...block, titleLine1: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Tiêu đề dòng 2 (tô màu nhấn)</label>
          <input
            type="text"
            value={block.titleLine2}
            onChange={(e) => onChange({ ...block, titleLine2: e.target.value })}
            className={inputCls}
          />
        </div>
      </div>

      <div>
        <label className={labelCls}>Mô tả lời mời liên hệ</label>
        <textarea
          rows={2}
          value={block.description}
          onChange={(e) => onChange({ ...block, description: e.target.value })}
          className={inputCls}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className={labelCls}>Hotline chính (để trống = lấy chung)</label>
          <input
            type="text"
            value={block.hotline}
            onChange={(e) => onChange({ ...block, hotline: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Hotline phụ</label>
          <input
            type="text"
            value={block.secondaryHotline}
            onChange={(e) => onChange({ ...block, secondaryHotline: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Email (để trống = lấy chung)</label>
          <input
            type="text"
            value={block.email}
            onChange={(e) => onChange({ ...block, email: e.target.value })}
            className={inputCls}
          />
        </div>
      </div>

      <div>
        <label className={labelCls}>Địa chỉ văn phòng / người phụ trách (hỗ trợ xuống dòng)</label>
        <textarea
          rows={3}
          value={block.address}
          onChange={(e) => onChange({ ...block, address: e.target.value })}
          className={inputCls}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-slate-200 pt-3">
        <div>
          <label className={labelCls}>Tiêu đề Form tư vấn</label>
          <input
            type="text"
            value={block.formHeading}
            onChange={(e) => onChange({ ...block, formHeading: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Mô tả dưới tiêu đề Form</label>
          <input
            type="text"
            value={block.formDescription}
            onChange={(e) => onChange({ ...block, formDescription: e.target.value })}
            className={inputCls}
          />
        </div>
      </div>
      <p className="text-xs text-slate-500">
        Form này được đấu trực tiếp vào hệ thống Form CRM của CIC (mã form Tư vấn Dịch vụ), tự động lưu lead và điều hướng sang trang Cảm ơn.
      </p>
    </div>
  );
}
