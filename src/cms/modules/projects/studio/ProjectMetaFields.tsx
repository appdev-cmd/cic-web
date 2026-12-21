'use client';

import React from 'react';
import { ImagePlus, Plus, Trash2 } from 'lucide-react';
import type {
  ProjectCtaBannerConfig,
  ProjectFactItem,
  ProjectHeroConfig,
  ProjectHeroImagePosition,
  ProjectSidebarConfig,
  ProjectTagsStyle,
} from '@/features/projects/domain/projectLayoutContract';

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none transition-colors focus:border-orange-500';
const labelCls = 'mb-1 block text-[11px] font-bold text-slate-700';

interface ImageFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onPick: () => void;
}

export function ProjectImagePickerField({
  label,
  value,
  onChange,
  onPick,
}: ImageFieldProps) {
  return (
    <div>
      <span className={labelCls}>{label}</span>
      <div className="flex gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/api/media/... hoặc /images/..."
          className={inputCls}
        />
        <button
          type="button"
          onClick={onPick}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-orange-200 bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-bold shrink-0 cursor-pointer"
        >
          <ImagePlus size={14} />
          Chọn ảnh
        </button>
      </div>
      {value.trim() ? (
        <div className="mt-2 rounded-lg overflow-hidden border border-slate-200 bg-slate-50 h-28 flex items-center justify-center">
          <img
            src={value.trim()}
            alt=""
            className="w-full h-full object-cover"
          />
        </div>
      ) : null}
    </div>
  );
}

export function ProjectHeroFields({
  hero,
  onChange,
  onPickImage,
}: {
  hero: ProjectHeroConfig;
  onChange: (next: ProjectHeroConfig) => void;
  onPickImage: (currentUrl: string, apply: (url: string) => void) => void;
}) {
  const update = <K extends keyof ProjectHeroConfig>(key: K, val: ProjectHeroConfig[K]) =>
    onChange({ ...hero, [key]: val });

  return (
    <div className="space-y-4">
      <div>
        <label className={labelCls}>Nhãn nhỏ phía trên (Eyebrow)</label>
        <input
          type="text"
          value={hero.eyebrow}
          onChange={(e) => update('eyebrow', e.target.value)}
          placeholder="TƯ VẤN BIM / DIGITAL TWINS"
          className={inputCls}
        />
      </div>

      <div>
        <label className={labelCls}>Tiêu đề Hero (để trống sẽ lấy Tên dự án)</label>
        <textarea
          rows={2}
          value={hero.title}
          onChange={(e) => update('title', e.target.value)}
          className={inputCls}
        />
      </div>

      <div>
        <label className={labelCls}>Câu trích dẫn ngắn (để trống sẽ lấy Tagline)</label>
        <textarea
          rows={3}
          value={hero.tagline}
          onChange={(e) => update('tagline', e.target.value)}
          className={inputCls}
        />
      </div>

      <ProjectImagePickerField
        label="Ảnh nền Hero (để trống sẽ lấy ảnh đại diện)"
        value={hero.image}
        onChange={(v) => update('image', v)}
        onPick={() => onPickImage(hero.image, (url) => update('image', url))}
      />

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Vị trí cắt ảnh nền</label>
          <select
            value={hero.imagePosition}
            onChange={(e) => update('imagePosition', e.target.value as ProjectHeroImagePosition)}
            className={inputCls}
          >
            <option value="center">Chính giữa</option>
            <option value="center-40">Lệch trên (40%)</option>
            <option value="top">Sát đỉnh</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Alt ảnh</label>
          <input
            type="text"
            value={hero.imageAlt}
            onChange={(e) => update('imageAlt', e.target.value)}
            className={inputCls}
          />
        </div>
      </div>

      <div className="pt-3 border-t border-slate-200 grid grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Nút CTA Hero (tùy chọn)</label>
          <input
            type="text"
            value={hero.ctaLabel}
            onChange={(e) => update('ctaLabel', e.target.value)}
            placeholder="Xem mô hình dự án ↓"
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Đường dẫn / Anchor</label>
          <input
            type="text"
            value={hero.ctaHref}
            onChange={(e) => update('ctaHref', e.target.value)}
            placeholder="#bim-mo-hinh"
            className={inputCls}
          />
        </div>
      </div>
    </div>
  );
}

export function ProjectFactsFields({
  facts,
  onChange,
}: {
  facts: ProjectFactItem[];
  onChange: (next: ProjectFactItem[]) => void;
}) {
  const updateAt = (index: number, patch: Partial<ProjectFactItem>) => {
    const next = facts.map((item, idx) => (idx === index ? { ...item, ...patch } : item));
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <p className="text-[11px] text-slate-500 leading-relaxed">
        Thanh chỉ số nổi đè đáy Hero (tối đa 4 ô). Mẫu BIM thường dùng 3 ô, mẫu CSS thường dùng 4 ô.
      </p>

      {facts.map((fact, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-orange-700">Ô chỉ số #{idx + 1}</span>
            <button
              type="button"
              onClick={() => onChange(facts.filter((_, i) => i !== idx))}
              className="p-1 rounded-md border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
              aria-label="Xóa ô chỉ số"
            >
              <Trash2 size={12} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>Nhãn</label>
              <input
                type="text"
                value={fact.label}
                onChange={(e) => updateAt(idx, { label: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Giá trị</label>
              <input
                type="text"
                value={fact.value}
                onChange={(e) => updateAt(idx, { value: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-[11px] font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(fact.highlight)}
              onChange={(e) => updateAt(idx, { highlight: e.target.checked })}
              className="accent-orange-600"
            />
            Nhấn màu cam nổi bật (ví dụ: &ldquo;Đạt chuẩn&rdquo;)
          </label>
        </div>
      ))}

      {facts.length < 4 ? (
        <button
          type="button"
          onClick={() =>
            onChange([...facts, { label: 'Chỉ số mới', value: '—', highlight: false }])
          }
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-orange-300 bg-orange-50/50 py-2 text-xs font-bold text-orange-700 hover:bg-orange-50 cursor-pointer"
        >
          <Plus size={14} />
          Thêm ô chỉ số
        </button>
      ) : null}
    </div>
  );
}

export function ProjectSidebarFields({
  sidebar,
  onChange,
}: {
  sidebar: ProjectSidebarConfig;
  onChange: (next: ProjectSidebarConfig) => void;
}) {
  const update = <K extends keyof ProjectSidebarConfig>(key: K, val: ProjectSidebarConfig[K]) =>
    onChange({ ...sidebar, [key]: val });

  return (
    <div className="space-y-4">
      <p className="text-[11px] text-slate-500 leading-relaxed">
        Dữ liệu Chủ đầu tư, Địa điểm, Thời gian, Giải pháp và Danh sách công nghệ/tiêu chuẩn được lấy tự động từ tab <strong>Thông tin &amp; Metadata</strong>.
      </p>
      <div>
        <label className={labelCls}>Tiêu đề hộp thông tin</label>
        <input
          type="text"
          value={sidebar.title}
          onChange={(e) => update('title', e.target.value)}
          placeholder="Thông tin dự án"
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Tiêu đề mục Công nghệ / Tiêu chuẩn</label>
        <input
          type="text"
          value={sidebar.tagsHeading}
          onChange={(e) => update('tagsHeading', e.target.value)}
          placeholder="Tiêu chuẩn & Pháp lý áp dụng"
          className={inputCls}
        />
      </div>
      <div>
        <label className={labelCls}>Kiểu hiển thị tag</label>
        <select
          value={sidebar.tagsStyle}
          onChange={(e) => update('tagsStyle', e.target.value as ProjectTagsStyle)}
          className={inputCls}
        >
          <option value="bullets">Danh sách chấm tròn (mẫu BIM)</option>
          <option value="pills">Thẻ pill có dấu ✓ (mẫu CSS)</option>
        </select>
      </div>
      <div className="space-y-2 pt-2 border-t border-slate-200">
        <label className="flex items-center gap-2 text-xs text-slate-700 font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={sidebar.showRelatedLinks !== false}
            onChange={(e) => update('showRelatedLinks', e.target.checked)}
            className="accent-orange-600"
          />
          Hiện Sản phẩm &amp; Dịch vụ liên quan
        </label>
        <label className="flex items-center gap-2 text-xs text-slate-700 font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={sidebar.showConsultationButton !== false}
            onChange={(e) => update('showConsultationButton', e.target.checked)}
            className="accent-orange-600"
          />
          Hiện nút Yêu cầu tư vấn
        </label>
      </div>
      {sidebar.showConsultationButton !== false ? (
        <div>
          <label className={labelCls}>Nhãn nút tư vấn</label>
          <input
            type="text"
            value={sidebar.ctaLabel}
            onChange={(e) => update('ctaLabel', e.target.value)}
            placeholder="Yêu cầu tư vấn ngay"
            className={inputCls}
          />
        </div>
      ) : null}
    </div>
  );
}

export function ProjectCtaBannerFields({
  showRelatedProjects,
  showCtaBanner,
  ctaBanner,
  onChangeRelated,
  onChangeShowCta,
  onChangeCta,
}: {
  showRelatedProjects: boolean;
  showCtaBanner: boolean;
  ctaBanner: ProjectCtaBannerConfig;
  onChangeRelated: (next: boolean) => void;
  onChangeShowCta: (next: boolean) => void;
  onChangeCta: (next: ProjectCtaBannerConfig) => void;
}) {
  const update = <K extends keyof ProjectCtaBannerConfig>(key: K, val: ProjectCtaBannerConfig[K]) =>
    onChangeCta({ ...ctaBanner, [key]: val });

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-xs text-slate-700 font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={showRelatedProjects}
            onChange={(e) => onChangeRelated(e.target.checked)}
            className="accent-orange-600"
          />
          Hiển thị khối Dự án tiêu biểu (3 thẻ liên quan)
        </label>
        <label className="flex items-center gap-2 text-xs text-slate-700 font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={showCtaBanner}
            onChange={(e) => onChangeShowCta(e.target.checked)}
            className="accent-orange-600"
          />
          Hiển thị banner kêu gọi tư vấn cuối trang
        </label>
      </div>
      {showCtaBanner ? (
        <div className="space-y-3 pt-3 border-t border-slate-200">
          <div>
            <label className={labelCls}>Tiêu đề banner</label>
            <input
              type="text"
              value={ctaBanner.title}
              onChange={(e) => update('title', e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Mô tả ngắn</label>
            <textarea
              rows={2}
              value={ctaBanner.description}
              onChange={(e) => update('description', e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>Nút chính</label>
              <input
                type="text"
                value={ctaBanner.primaryLabel}
                onChange={(e) => update('primaryLabel', e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Nút phụ</label>
              <input
                type="text"
                value={ctaBanner.secondaryLabel}
                onChange={(e) => update('secondaryLabel', e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
