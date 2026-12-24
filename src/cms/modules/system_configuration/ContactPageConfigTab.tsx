'use client';

import React, { useMemo, useState, useTransition } from 'react';
import { Building2, ExternalLink, MessageSquare, Save, Sliders } from 'lucide-react';
import type {
  ContactPageConfigBilingual,
  ContactPageLocaleText,
} from '@/features/contact/domain/contactPageConfig';
import { saveContactPageConfigAction } from '@/features/contact/server/pageConfigActions';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import { CmsButton } from '../../components/ui/CmsButton';
import { ContactPageListsEditor } from './ContactPageListsEditor';

interface ContactPageConfigTabProps {
  initialConfig: ContactPageConfigBilingual;
  canEdit: boolean;
  onGoToSettings: () => void;
  onGoToBranches: () => void;
}

const inputCls =
  'w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 disabled:bg-slate-50 disabled:text-slate-400';

const labelCls = 'block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1';

function cloneConfig(src: ContactPageConfigBilingual): ContactPageConfigBilingual {
  return {
    vi: JSON.parse(JSON.stringify(src.vi)) as ContactPageLocaleText,
    en: JSON.parse(JSON.stringify(src.en)) as ContactPageLocaleText,
  };
}

export function ContactPageConfigTab({
  initialConfig,
  canEdit,
  onGoToSettings,
  onGoToBranches,
}: ContactPageConfigTabProps) {
  const { showToast } = useCmsToast();
  const [pending, startTransition] = useTransition();
  const [locale, setLocale] = useState<'vi' | 'en'>('vi');
  const [savedSnapshot, setSavedSnapshot] = useState<ContactPageConfigBilingual>(() =>
    cloneConfig(initialConfig),
  );
  const [draft, setDraft] = useState<ContactPageConfigBilingual>(() => cloneConfig(initialConfig));

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(savedSnapshot),
    [draft, savedSnapshot],
  );
  const current = draft[locale];

  const updateCurrent = (patch: Partial<ContactPageLocaleText>) => {
    setDraft((prev) => ({
      ...prev,
      [locale]: { ...prev[locale], ...patch },
    }));
  };

  const handleSave = () => {
    if (!canEdit || !isDirty || pending) return;
    startTransition(async () => {
      try {
        const res = await saveContactPageConfigAction(draft);
        setSavedSnapshot(cloneConfig(res.config));
        setDraft(cloneConfig(res.config));
        showToast('Đã lưu nội dung trang Liên hệ (VI & EN).', 'success');
      } catch (err) {
        showToast(sanitizeCmsErrorMessage(err, 'Không thể lưu cấu hình trang Liên hệ.'), 'error');
      }
    });
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-orange-600" />
            <span>Nội dung trang Liên hệ (VI &amp; EN)</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Đồng bộ biểu mẫu tư vấn cho <strong>cả trang Liên hệ, trang chủ và Biểu mẫu CMS</strong> (`cic_config: contact_page_config` &amp; `cic_form_fields`).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setLocale('vi')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                locale === 'vi'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              Tiếng Việt
            </button>
            <button
              type="button"
              onClick={() => setLocale('en')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                locale === 'en'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              English
            </button>
          </div>

          {isDirty && (
            <CmsButton
              type="button"
              size="sm"
              variant="secondary"
              disabled={pending}
              onClick={() => setDraft(cloneConfig(savedSnapshot))}
            >
              Hủy thay đổi
            </CmsButton>
          )}

          <CmsButton
            type="button"
            size="sm"
            variant="primary"
            disabled={!canEdit || !isDirty}
            loading={pending}
            loadingText="Đang lưu..."
            leadingIcon={<Save className="w-4 h-4" />}
            onClick={handleSave}
          >
            Lưu trang Liên hệ
          </CmsButton>
        </div>
      </div>

      {/* Helpful cross-links to SSOT tabs */}
      <div className="flex flex-wrap items-center gap-2 text-xs bg-orange-50/70 border border-orange-200/80 rounded-xl px-4 py-3 text-orange-900">
        <span className="font-semibold">Nguồn dữ liệu liên kết:</span>
        <button
          type="button"
          onClick={onGoToSettings}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-orange-200 text-orange-700 hover:bg-orange-100 font-semibold cursor-pointer"
        >
          <Sliders className="w-3.5 h-3.5" />
          Zalo OA, Hotline, Email
        </button>
        <button
          type="button"
          onClick={onGoToBranches}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-orange-200 text-orange-700 hover:bg-orange-100 font-semibold cursor-pointer"
        >
          <Building2 className="w-3.5 h-3.5" />
          Địa chỉ &amp; Google Maps
        </button>
        <a
          href="/cms/forms"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-orange-200 text-orange-700 hover:bg-orange-100 font-semibold"
        >
          Biểu mẫu CMS
        </a>
        <a
          href={locale === 'en' ? '/en/contact' : '/contact'}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-orange-300 font-semibold ml-auto"
        >
          Xem trang {locale === 'en' ? 'EN' : 'VI'}
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Hero Fields */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
          Phần Hero &amp; Tiêu đề
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>Breadcrumb</label>
            <input type="text" disabled={!canEdit || pending} value={current.breadcrumbLabel} onChange={(e) => updateCurrent({ breadcrumbLabel: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Eyebrow</label>
            <input type="text" disabled={!canEdit || pending} value={current.heroEyebrow} onChange={(e) => updateCurrent({ heroEyebrow: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Badge giờ làm việc</label>
            <input type="text" disabled={!canEdit || pending} value={current.workingHoursBadge} onChange={(e) => updateCurrent({ workingHoursBadge: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Tiêu đề dòng 1 (Đen)</label>
            <input type="text" disabled={!canEdit || pending} value={current.heroTitleLine1} onChange={(e) => updateCurrent({ heroTitleLine1: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Tiêu đề dòng 2 (Cam CIC)</label>
            <input type="text" disabled={!canEdit || pending} value={current.heroTitleLine2} onChange={(e) => updateCurrent({ heroTitleLine2: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Nhãn khối nhu cầu nhanh</label>
            <input type="text" disabled={!canEdit || pending} value={current.needsLabel} onChange={(e) => updateCurrent({ needsLabel: e.target.value })} className={inputCls} />
          </div>
        </div>
        <div>
          <label className={labelCls}>Mô tả mở đầu</label>
          <textarea rows={2} disabled={!canEdit || pending} value={current.heroDescription} onChange={(e) => updateCurrent({ heroDescription: e.target.value })} className={inputCls} />
        </div>
      </div>

      {/* Left card & Form copy */}
      <div className="space-y-4 border-t border-slate-100 dark:border-slate-800 pt-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
          Kênh trao đổi, Bản đồ &amp; Biểu mẫu
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>Tiêu đề kênh trao đổi</label>
            <input type="text" disabled={!canEdit || pending} value={current.channelsTitle} onChange={(e) => updateCurrent({ channelsTitle: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Tên ô Zalo OA</label>
            <input type="text" disabled={!canEdit || pending} value={current.zaloTitle} onChange={(e) => updateCurrent({ zaloTitle: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Phụ đề Zalo OA</label>
            <input type="text" disabled={!canEdit || pending} value={current.zaloSubtitle} onChange={(e) => updateCurrent({ zaloSubtitle: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Phụ đề Email</label>
            <input type="text" disabled={!canEdit || pending} value={current.emailSubtitle} onChange={(e) => updateCurrent({ emailSubtitle: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Tiêu đề văn phòng &amp; bản đồ</label>
            <input type="text" disabled={!canEdit || pending} value={current.branchesTitle} onChange={(e) => updateCurrent({ branchesTitle: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Tiêu đề thanh Google Maps</label>
            <input type="text" disabled={!canEdit || pending} value={current.mapBarTitle} onChange={(e) => updateCurrent({ mapBarTitle: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Tiêu đề thẻ Form</label>
            <input type="text" disabled={!canEdit || pending} value={current.formTitle} onChange={(e) => updateCurrent({ formTitle: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Nhãn chọn nhu cầu trong Form</label>
            <input type="text" disabled={!canEdit || pending} value={current.topicLabel} onChange={(e) => updateCurrent({ topicLabel: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Nút gửi yêu cầu</label>
            <input type="text" disabled={!canEdit || pending} value={current.submitLabel} onChange={(e) => updateCurrent({ submitLabel: e.target.value })} className={inputCls} />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Mô tả dưới tiêu đề Form</label>
            <input type="text" disabled={!canEdit || pending} value={current.formSubtitle} onChange={(e) => updateCurrent({ formSubtitle: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Placeholder ô mô tả</label>
            <input type="text" disabled={!canEdit || pending} value={current.notePlaceholder} onChange={(e) => updateCurrent({ notePlaceholder: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Nhãn mục mở rộng Họ tên / Công ty</label>
            <input type="text" disabled={!canEdit || pending} value={current.extraDetailsLabel} onChange={(e) => updateCurrent({ extraDetailsLabel: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Ghi chú bảo mật cuối Form</label>
            <input type="text" disabled={!canEdit || pending} value={current.securityFootnote} onChange={(e) => updateCurrent({ securityFootnote: e.target.value })} className={inputCls} />
          </div>
        </div>
      </div>

      {/* Lists Editor */}
      <div className="border-t border-slate-100 dark:border-slate-800 pt-5">
        <ContactPageListsEditor
          value={current}
          disabled={!canEdit || pending}
          onUpdate={updateCurrent}
        />
      </div>
    </div>
  );
}
