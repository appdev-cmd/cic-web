'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  FileText,
  Layers,
  Save,
  Search,
} from 'lucide-react';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import {
  generateOutlineAction,
  generateSeoAction,
  suggestRelatedEntitiesAction,
} from '@/features/ai-operator/server/shared-actions';
import {
  SERVICE_DOMAINS,
  type ServiceDomainOption,
} from '@/features/services/domain/serviceCatalogContract';
import { resolveServiceFallbackVisualPreset } from '@/features/services/domain/serviceLandingContract';
import { CmsConfirmModal } from '@/shared/ui/cms';
import { CmsButton } from '@/shared/ui/cms/CmsButton';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import type { CmsLocale } from '../../data/CmsDataSource';
import { PageMediaPickerModal } from '../static_pages/PageMediaPickerModal';
import { ServiceContentTab } from './landing/ServiceContentTab';
import { ServiceGeneralTab } from './landing/ServiceGeneralTab';
import { ServiceSeoTab } from './landing/ServiceSeoTab';
import type { ServiceItem } from './types';

interface ServiceFormViewProps {
  service: ServiceItem;
  locale?: CmsLocale;
  canEdit?: boolean;
  canPublish?: boolean;
  featuredCount?: number;
  domains?: readonly ServiceDomainOption[];
  onBack: () => void;
  onSave: (updated: ServiceItem) => Promise<void> | void;
  onOpenPreview: (item: ServiceItem) => void;
  onOpenFeaturedModal?: () => void;
  productOptions?: Array<{ id: string; label: string; image?: string; published?: boolean }>;
}

type EditorTab = 'general' | 'content' | 'seo';

const slugify = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const ServiceFormView: React.FC<ServiceFormViewProps> = ({
  service,
  locale = 'vi',
  canEdit = true,
  canPublish = true,
  featuredCount = 0,
  domains,
  onBack,
  onSave,
  onOpenPreview,
  onOpenFeaturedModal,
  productOptions = [],
}) => {
  const domainOptions = domains && domains.length > 0 ? domains : SERVICE_DOMAINS;
  const { showToast } = useCmsToast();
  const [formData, setFormData] = useState<ServiceItem>({ ...service });
  const [activeTab, setActiveTab] = useState<EditorTab>('general');
  const [isDirty, setIsDirty] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isMediaPickerOpen, setIsMediaPickerOpen] = useState(false);
  const [manualSlug, setManualSlug] = useState(Boolean(service.slug));
  const [pendingProcessHtml, setPendingProcessHtml] = useState<string | null>(null);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);

  const handleBackClick = () => {
    if (isDirty) {
      setShowLeaveConfirm(true);
      return;
    }
    onBack();
  };

  useEffect(() => {
    setFormData({ ...service });
    setManualSlug(Boolean(service.slug));
    setIsDirty(false);
    setFormError(null);
  }, [service]);

  const handleChange = (field: keyof ServiceItem, value: unknown) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setIsDirty(true);
  };

  const handleTitleChange = (title: string) => {
    setFormData((prev) => ({
      ...prev,
      title,
      slug: manualSlug ? prev.slug : slugify(title),
    }));
    setIsDirty(true);
  };

  const handleAiSeo = async () => {
    const res = await generateSeoAction({
      title: formData.title,
      content: formData.summary || formData.description,
      moduleType: 'service',
    });
    setFormData((prev) => ({
      ...prev,
      meta_title: res.seo_title || prev.meta_title,
      meta_description: res.seo_description || prev.meta_description,
      meta_keywords: res.seo_keyword || prev.meta_keywords,
    }));
    setIsDirty(true);
    showToast('Đã tối ưu thẻ SEO bằng AI!');
  };

  const handleAiOutline = async () => {
    if (!formData.title.trim()) return;
    try {
      const res = await generateOutlineAction({
        title: formData.title.trim(),
        moduleType: 'service',
      });
      if (formData.description.trim().length > 40) {
        setPendingProcessHtml(res.outlineHtml);
      } else {
        handleChange('description', res.outlineHtml);
        showToast('Đã tạo khung quy trình dịch vụ chuẩn!');
      }
    } catch {
      showToast('Không thể tạo khung quy trình AI lúc này.', 'error');
    }
  };

  const handleSuggestProducts = async () => {
    if (!formData.title.trim() || productOptions.length === 0) return;
    try {
      const res = await suggestRelatedEntitiesAction({
        title: formData.title,
        context: `${formData.summary} ${formData.tags || ''} ${formData.description}`,
        entityType: 'product',
        candidates: productOptions,
        maxSelect: 4,
      });
      if (res.selectedIds.length > 0) {
        const merged = Array.from(new Set([...(formData.related_product_ids || []), ...res.selectedIds]));
        handleChange('related_product_ids', merged);
        showToast(`Đã gợi ý ${res.selectedIds.length} sản phẩm phù hợp!`);
      } else {
        showToast('Không tìm thấy sản phẩm khớp với dịch vụ này.');
      }
    } catch {
      showToast('Không thể gợi ý sản phẩm lúc này.', 'error');
    }
  };

  const persist = async (nextStatus?: 'draft' | 'published') => {
    setFormError(null);
    if (!formData.title.trim()) {
      const msg = 'Vui lòng nhập tên dịch vụ.';
      setFormError(msg);
      showToast(msg, 'error');
      setActiveTab('general');
      return;
    }
    const updated: ServiceItem = {
      ...formData,
      slug: formData.slug.trim() || slugify(formData.title),
      editorial_status: nextStatus ?? formData.editorial_status,
      updated_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
    };
    try {
      setIsSubmitting(true);
      await onSave(updated);
      setIsDirty(false);
    } catch (error) {
      const msg = sanitizeCmsErrorMessage(error, 'Không thể lưu dịch vụ. Vui lòng thử lại.');
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const tabs: Array<{ key: EditorTab; label: string; icon: React.ReactNode }> = [
    { key: 'general', label: '1. Thông tin & Thẻ Hub', icon: <Layers size={15} /> },
    { key: 'content', label: '2. Trình dựng nội dung', icon: <FileText size={15} /> },
    { key: 'seo', label: '3. SEO & Đa ngôn ngữ', icon: <Search size={15} /> },
  ];

  return (
    <div className="space-y-5 pb-20">
      {/* Sticky Top Action Bar */}
      <div className="cms-sticky-action bg-white/95 backdrop-blur border border-slate-200 rounded-xl p-3 sm:p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={handleBackClick}
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            title="Quay lại danh sách"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
              {formData.id ? formData.title || 'Chỉnh sửa dịch vụ' : 'Thêm dịch vụ mới'}
            </h2>
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <span className="font-mono">/{formData.slug || 'chua-co-slug'}</span>
              {isDirty && <span className="text-amber-600 font-semibold">• Chưa lưu thay đổi</span>}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CmsButton variant="secondary" leadingIcon={<Eye size={15} />} onClick={() => onOpenPreview(formData)}>
            Xem trước
          </CmsButton>
          {canEdit && (
            <CmsButton
              variant="secondary"
              leadingIcon={<Save size={15} />}
              disabled={isSubmitting}
              onClick={() => persist()}
            >
              {isSubmitting ? 'Đang lưu...' : 'Lưu'}
            </CmsButton>
          )}
          {canPublish && (
            <CmsButton
              variant="primary"
              leadingIcon={<CheckCircle2 size={15} />}
              disabled={isSubmitting}
              onClick={() => persist('published')}
            >
              Xuất bản
            </CmsButton>
          )}
        </div>
      </div>

      {formError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* 3-Tab Navigation (orange active, white inactive) */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-[8px] text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                active
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-orange-200 hover:text-orange-600'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'general' && (
        <ServiceGeneralTab
          formData={formData}
          domainOptions={domainOptions}
          productOptions={productOptions}
          manualSlug={manualSlug}
          featuredCount={featuredCount}
          onChange={handleChange}
          onTitleChange={handleTitleChange}
          onManualSlugChange={setManualSlug}
          onOpenMediaPicker={() => setIsMediaPickerOpen(true)}
          onSuggestProducts={handleSuggestProducts}
          onOpenFeaturedModal={onOpenFeaturedModal}
        />
      )}

      {activeTab === 'content' && (
        <ServiceContentTab
          formData={formData}
          locale={locale === 'en' ? 'en' : 'vi'}
          productOptions={productOptions}
          isDirty={isDirty}
          isSubmitting={isSubmitting}
          canEdit={canEdit}
          canPublish={canPublish}
          onChange={handleChange}
          onGenerateOutline={handleAiOutline}
          onPreview={() => onOpenPreview(formData)}
          onSave={() => void persist()}
          onPublish={() => void persist('published')}
          onBackToGeneral={() => setActiveTab('general')}
        />
      )}

      {activeTab === 'seo' && (
        <ServiceSeoTab
          formData={formData}
          onChange={handleChange}
          onGenerateSeo={handleAiSeo}
          onFocusField={(key) => {
            setActiveTab(key === 'description' ? 'content' : 'general');
          }}
          onToast={(msg, tone) => showToast(msg, tone)}
        />
      )}

      {isMediaPickerOpen && (
        <PageMediaPickerModal
          currentId={formData.thumbnail_url || ''}
          returnValue="url"
          locale={locale}
          defaultFolder="services"
          onClose={() => setIsMediaPickerOpen(false)}
          onConfirm={(mediaUrl) => {
            if (mediaUrl) {
              const fallbackPreset = resolveServiceFallbackVisualPreset({
                cardVisualPreset: formData.card_visual_preset,
                landingConfig: formData.landing_config || formData.landing_config_en,
                categoryKey: formData.category_key,
                slug: formData.slug,
              });
              handleChange('thumbnail_url', mediaUrl);
              handleChange('card_visual_preset', fallbackPreset);
            }
          }}
        />
      )}

      <CmsConfirmModal
        isOpen={Boolean(pendingProcessHtml)}
        title="Thay thế nội dung bằng Khung quy trình AI?"
        description="Nội dung hiện tại sẽ được thay thế bằng Khung quy trình chuẩn của AI. Bạn có muốn tiếp tục?"
        confirmLabel="Thay thế nội dung"
        variant="warning"
        zIndex="z-[80]"
        onClose={() => setPendingProcessHtml(null)}
        onConfirm={() => {
          if (pendingProcessHtml) {
            handleChange('description', pendingProcessHtml);
            setPendingProcessHtml(null);
            showToast('Đã tạo khung quy trình dịch vụ chuẩn!');
          }
        }}
      />

      <CmsConfirmModal
        isOpen={showLeaveConfirm}
        title="Rời khỏi trình chỉnh sửa?"
        description="Bạn có thay đổi chưa được lưu. Nếu quay lại danh sách bây giờ, các chỉnh sửa chưa lưu sẽ bị mất."
        confirmLabel="Rời khỏi trang"
        cancelLabel="Ở lại chỉnh sửa"
        variant="warning"
        zIndex="z-[80]"
        onClose={() => setShowLeaveConfirm(false)}
        onConfirm={() => {
          setShowLeaveConfirm(false);
          onBack();
        }}
      />
    </div>
  );
};
