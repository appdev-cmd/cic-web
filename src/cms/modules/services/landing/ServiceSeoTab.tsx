'use client';

import React from 'react';
import { BilingualTranslationPanel } from '@/cms/components/BilingualTranslationPanel';
import { ContentQualityPanel } from '@/cms/components/ContentQualityPanel';
import { CmsSeoFieldsCard } from '@/cms/components/ui/CmsSeoFieldsCard';
import type { ServiceItem } from '../types';

interface ServiceSeoTabProps {
  formData: ServiceItem;
  onChange: (field: keyof ServiceItem, value: unknown) => void;
  onGenerateSeo: () => Promise<void>;
  onFocusField: (fieldKey: string) => void;
  onToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

export function ServiceSeoTab({
  formData,
  onChange,
  onGenerateSeo,
  onFocusField,
  onToast,
}: ServiceSeoTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 space-y-6">
        <CmsSeoFieldsCard
          id="field-seo_title"
          heading="Cấu hình SEO Google"
          descriptionRows={3}
          seoTitle={formData.meta_title}
          seoKeyword={formData.meta_keywords}
          seoDescription={formData.meta_description}
          onChangeSeoTitle={(v) => onChange('meta_title', v)}
          onChangeSeoKeyword={(v) => onChange('meta_keywords', v)}
          onChangeSeoDescription={(v) => onChange('meta_description', v)}
          onAiOptimize={onGenerateSeo}
          aiDisabled={!formData.title.trim()}
        />

        <BilingualTranslationPanel
          entityLabel="dịch vụ"
          mediaFolder="services"
          defaultExpanded
          onToast={onToast}
          fields={[
            {
              key: 'title_en',
              label: 'Tên dịch vụ (EN)',
              value: formData.title_en ?? '',
              onChange: (v) => onChange('title_en', v),
              sourceValue: formData.title,
              type: 'text',
            },
            {
              key: 'alias_en',
              label: 'Slug / Alias (EN)',
              value: formData.alias_en ?? '',
              onChange: (v) => onChange('alias_en', v),
              sourceValue: formData.slug,
              type: 'slug',
              autoSlugFromKey: 'title_en',
            },
            {
              key: 'summary_en',
              label: 'Mô tả ngắn (EN)',
              value: formData.summary_en ?? '',
              onChange: (v) => onChange('summary_en', v),
              sourceValue: formData.summary,
              type: 'textarea',
              rows: 3,
            },
            {
              key: 'content_en',
              label: 'Nội dung RichText (EN)',
              value: formData.content_en ?? '',
              onChange: (v) => onChange('content_en', v),
              sourceValue: formData.description,
              type: 'richtext',
            },
            {
              key: 'seo_title_en',
              label: 'Meta Title (EN)',
              value: formData.seo_title_en ?? '',
              onChange: (v) => onChange('seo_title_en', v),
              sourceValue: formData.meta_title,
              type: 'text',
              isSeo: true,
            },
            {
              key: 'seo_keyword_en',
              label: 'Meta Keywords (EN)',
              value: formData.seo_keyword_en ?? '',
              onChange: (v) => onChange('seo_keyword_en', v),
              sourceValue: formData.meta_keywords,
              type: 'text',
              isSeo: true,
            },
            {
              key: 'seo_description_en',
              label: 'Meta Description (EN)',
              value: formData.seo_description_en ?? '',
              onChange: (v) => onChange('seo_description_en', v),
              sourceValue: formData.meta_description,
              type: 'textarea',
              rows: 2,
              isSeo: true,
            },
          ]}
        />
      </div>

      <div className="lg:col-span-4 space-y-6">
        <ContentQualityPanel
          title="Trạng thái xuất bản"
          onFieldFocus={onFocusField}
          checks={[
            { label: 'Tên dịch vụ', passed: Boolean(formData.title.trim()), required: true, group: 'content', fieldKey: 'title' },
            { label: 'Đường dẫn dịch vụ chuẩn', passed: Boolean(formData.slug.trim()), required: true, group: 'seo', fieldKey: 'slug' },
            { label: 'Tóm tắt ngắn', passed: formData.summary.trim().length >= 20, required: true, group: 'content', fieldKey: 'summary' },
            {
              label: formData.layout_mode === 'landing' ? 'Cấu hình Block Landing Page' : 'Nội dung mô tả chi tiết',
              passed:
                formData.layout_mode === 'landing'
                  ? Boolean(formData.landing_config?.trim())
                  : formData.description.replace(/<[^>]+>/g, '').trim().length > 30,
              required: true,
              group: 'content',
              fieldKey: 'description',
            },
            { label: 'Ảnh đại diện dịch vụ', passed: Boolean(formData.thumbnail_url), required: false, group: 'media', fieldKey: 'thumbnail_url' },
            {
              label: 'Tiêu đề & Mô tả tìm kiếm Google',
              passed: Boolean(formData.meta_title.trim() && formData.meta_description.trim()),
              required: false,
              group: 'seo',
              fieldKey: 'seo_title',
            },
            { label: 'Từ khóa chủ đề', passed: Boolean(formData.tags?.trim()), required: false, group: 'classification', fieldKey: 'tags' },
          ]}
        />
      </div>
    </div>
  );
}
