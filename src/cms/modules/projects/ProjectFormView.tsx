import React, { useMemo, useState } from 'react';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import {
  ArrowLeft,
  BriefcaseBusiness,
  Eye,
  FileText,
  Image,
  Images,
  Link2,
  Save,
  Search,
  Upload,
  X,
  Sparkles,
  Globe,
  ExternalLink,
} from 'lucide-react';
import { CmsButton } from '../../components/ui/CmsButton';
import { CmsConfirmModal } from '@/shared/ui/cms';
import { SearchableSelect, SearchableMultiSelect } from '../../components/SearchableSelect';
import { RichTextEditor } from '../static_pages/RichTextEditor';
import { PageMediaPickerModal } from '../static_pages/PageMediaPickerModal';
import { AiMagicWand } from '@/features/ai-operator/components/AiMagicWand';
import { ContentQualityPanel } from '@/cms/components/ContentQualityPanel';
import { BilingualTranslationPanel } from '@/cms/components/BilingualTranslationPanel';
import { CmsFormFeaturedPinCard } from '@/cms/components/ui/CmsFormFeaturedPinCard';
import { CmsSeoFieldsCard } from '@/cms/components/ui/CmsSeoFieldsCard';
import {
  generateProjectSmartDraftAction,
  generateSeoAction,
  generateSummaryAction,
  generateOutlineAction,
  translateFieldsAction,
  suggestRelatedEntitiesAction,
} from '@/features/ai-operator/server/shared-actions';
import type { CmsProject, ProjectRelationOption } from './types';
import { FEATURED_CONTENT_LIMITS } from '../featuredContentPolicy';
import { LayoutTemplate } from 'lucide-react';
import type { ProjectLayoutMode } from '@/features/projects/domain/projectLayoutContract';
import { ProjectPageBuilderTab } from './studio/ProjectPageBuilderTab';

interface Props {
  project: CmsProject | null;
  allProjects?: CmsProject[];
  productOptions: ProjectRelationOption[];
  serviceOptions: ProjectRelationOption[];
  sectorOptions?: string[];
  featuredCount: number;
  locale?: 'vi' | 'en';
  onSave: (project: CmsProject) => Promise<void> | void;
  onPreview: (project: CmsProject) => void;
  onCancel: () => void;
  onOpenFeaturedModal?: () => void;
}

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none transition-colors focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white';
const labelClass = 'mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300';
const splitLines = (value: string) =>
  value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
const slugify = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const ProjectFormView: React.FC<Props> = ({
  project,
  allProjects = [],
  productOptions,
  serviceOptions,
  sectorOptions = [],
  featuredCount,
  locale = 'vi',
  onSave,
  onPreview,
  onCancel,
  onOpenFeaturedModal,
}) => {
  const initial = useMemo<CmsProject>(
    () =>
      project ?? {
        id: `project_${Date.now()}`,
        title: '',
        alias: '',
        tagline: '',
        summary: '',
        content: '',
        layout_mode: 'classic',
        layout_config: '',
        layout_config_en: '',
        sector: '',
        solution: '',
        technologies: [],
        customer_name: '',
        location: '',
        start_year: null,
        end_year: null,
        is_ongoing: false,
        image: '',
        products_related: [],
        services_related: [],
        is_featured: false,
        published: false,
        ordering: 0,
        seo_title: '',
        seo_keyword: '',
        seo_description: '',
        title_en: '',
        alias_en: '',
        tagline_en: '',
        summary_en: '',
        content_en: '',
        sector_en: '',
        solution_en: '',
        location_en: '',
        seo_title_en: '',
        seo_keyword_en: '',
        seo_description_en: '',
        created_time: new Date().toISOString(),
        updated_time: new Date().toISOString(),
      },
    [project]
  );

  const [form, setForm] = useState(initial);
  const [editorTab, setEditorTab] = useState<'meta' | 'builder'>(
    initial.layout_mode && initial.layout_mode !== 'classic' ? 'builder' : 'meta',
  );
  const [technologyInput, setTechnologyInput] = useState(initial.technologies.join('\n'));
  const [manualAlias, setManualAlias] = useState(Boolean(project));
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const { showToast } = useCmsToast();

  // Tự động điền State
  const [isAutoFilling, setIsAutoFilling] = useState(false);
  const [hasAiAutoFilled, setHasAiAutoFilled] = useState(false);
  const [previousForm, setPreviousForm] = useState<CmsProject | null>(null);
  const [isTranslatingEn, setIsTranslatingEn] = useState(false);
  const [enCreatedInfo, setEnCreatedInfo] = useState<{ enName: string; enUrl: string } | null>(null);

  const set = <K extends keyof CmsProject>(key: K, value: CmsProject[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const isAnchorsReady = Boolean(
    form.title.trim().length >= 4 && form.customer_name.trim() && form.sector.trim()
  );

  const normalizedSectorOptions = useMemo(
    () =>
      Array.from(new Set(sectorOptions.map((item) => item.trim()).filter(Boolean))).sort((a, b) =>
        a.localeCompare(b, 'vi')
      ),
    [sectorOptions]
  );

  const sectorSelectOptions = useMemo(
    () => normalizedSectorOptions.map((item) => ({ id: item, name: item })),
    [normalizedSectorOptions]
  );

  const isCustomSector = useMemo(() => {
    const trimmed = form.sector.trim().toLowerCase();
    if (!trimmed) return false;
    return !normalizedSectorOptions.some((item) => item.toLowerCase() === trimmed);
  }, [form.sector, normalizedSectorOptions]);

  const handleSmartAutoFill = async () => {
    if (!form.title.trim()) return;
    try {
      setIsAutoFilling(true);
      setPreviousForm({ ...form, technologies: splitLines(technologyInput) });

      const draft = await generateProjectSmartDraftAction({
        title: form.title.trim(),
        customer_name: form.customer_name.trim(),
        sector: form.sector.trim(),
        location: form.location.trim(),
        locale: locale as 'vi' | 'en',
      });

      let suggestedProducts = form.products_related;
      let suggestedServices = form.services_related;

      if (form.products_related.length === 0 && productOptions.length > 0) {
        try {
          const pRes = await suggestRelatedEntitiesAction({
            title: form.title.trim(),
            context: `${form.sector} ${draft.solution} ${draft.summary}`,
            entityType: 'product',
            candidates: productOptions,
            maxSelect: 3,
          });
          if (pRes.selectedIds.length > 0) {
            suggestedProducts = pRes.selectedIds;
          }
        } catch {
          // non-blocking
        }
      }

      if (form.services_related.length === 0 && serviceOptions.length > 0) {
        try {
          const sRes = await suggestRelatedEntitiesAction({
            title: form.title.trim(),
            context: `${form.sector} ${draft.solution} ${draft.summary}`,
            entityType: 'service',
            candidates: serviceOptions,
            maxSelect: 2,
          });
          if (sRes.selectedIds.length > 0) {
            suggestedServices = sRes.selectedIds;
          }
        } catch {
          // non-blocking
        }
      }

      setForm((prev) => ({
        ...prev,
        tagline: prev.tagline || draft.tagline,
        summary: prev.summary || draft.summary,
        solution: prev.solution || draft.solution,
        technologies: prev.technologies.length > 0 ? prev.technologies : draft.technologies,
        seo_title: prev.seo_title || draft.seo_title,
        seo_description: prev.seo_description || draft.seo_description,
        seo_keyword: prev.seo_keyword || draft.seo_keyword,
        products_related: suggestedProducts,
        services_related: suggestedServices,
      }));

      if (!technologyInput.trim() && draft.technologies.length > 0) {
        setTechnologyInput(draft.technologies.join('\n'));
      }

      setHasAiAutoFilled(true);
      showToast('Hệ thống đã tự động điền Tagline, Tóm tắt, Giải pháp, Công nghệ, SEO & Nội dung liên quan!');
    } catch (err: any) {
      showToast(err?.message || 'Không thể tự động điền với AI. Vui lòng thử lại.');
    } finally {
      setIsAutoFilling(false);
    }
  };

  const handleUndoAutoFill = () => {
    if (previousForm) {
      setForm({ ...previousForm });
      setTechnologyInput(previousForm.technologies.join('\n'));
      setHasAiAutoFilled(false);
      setPreviousForm(null);
      showToast('Đã hoàn tác dữ liệu về ban đầu.');
    }
  };

  const handleAiSummary = async () => {
    if (!form.title.trim() && !form.content.trim()) {
      showToast('Cần có Tên dự án hoặc Nội dung chi tiết để tạo tóm tắt.');
      return;
    }
    const res = await generateSummaryAction({
      title: form.title,
      categoryName: form.sector || 'Dự án kỹ thuật',
      content: form.content,
      maxLength: 220,
    });
    if (res.summary) {
      set('summary', res.summary);
      showToast('Đã tối ưu tóm tắt dự án!');
    }
  };

  const [pendingOutlineHtml, setPendingOutlineHtml] = useState<string | null>(null);

  const handleAiOutline = async () => {
    if (!form.title.trim()) {
      showToast('Vui lòng nhập Tên dự án trước khi tạo dàn ý.');
      return;
    }
    const res = await generateOutlineAction({
      title: form.title,
      moduleType: 'project',
      notes: `Chủ đầu tư: ${form.customer_name || 'Đang cập nhật'}, Lĩnh vực: ${form.sector || 'Hạ tầng'}`,
    });
    if (res.outlineHtml) {
      if (form.content.trim() && form.content.trim() !== '<p></p>') {
        setPendingOutlineHtml(res.outlineHtml);
      } else {
        set('content', res.outlineHtml);
        showToast('Đã tạo khung hồ sơ năng lực dự án chuẩn!');
      }
    }
  };

  const handleAiSeo = async () => {
    if (!form.title.trim()) {
      showToast('Vui lòng nhập Tên dự án để tối ưu SEO.');
      return;
    }
    const res = await generateSeoAction({
      title: form.title,
      brandName: form.customer_name,
      categoryName: form.sector || 'Dự án tiêu biểu',
      content: form.content || form.summary,
      moduleType: 'project',
    });
    setForm((prev) => ({
      ...prev,
      seo_title: res.seo_title,
      seo_description: res.seo_description,
      seo_keyword: res.seo_keyword,
    }));
    showToast('Đã tối ưu bộ 3 thẻ SEO Google!');
  };

  const handleAiRelatedProducts = async () => {
    if (!form.title.trim()) {
      showToast('Vui lòng nhập Tên dự án trước khi gợi ý sản phẩm.');
      return;
    }
    try {
      const res = await suggestRelatedEntitiesAction({
        title: form.title,
        context: `${form.sector} ${form.solution} ${form.summary} ${form.technologies.join(' ')}`,
        entityType: 'product',
        candidates: productOptions,
        maxSelect: 4,
      });
      if (res.selectedIds.length > 0) {
        set('products_related', Array.from(new Set([...form.products_related, ...res.selectedIds])));
        showToast(`Đã gợi ý ${res.selectedIds.length} sản phẩm liên quan phù hợp!`);
      } else {
        showToast('Không tìm thấy sản phẩm khớp với dự án này.');
      }
    } catch {
      showToast('Không thể gợi ý sản phẩm lúc này.');
    }
  };

  const handleAiRelatedServices = async () => {
    if (!form.title.trim()) {
      showToast('Vui lòng nhập Tên dự án trước khi gợi ý dịch vụ.');
      return;
    }
    try {
      const res = await suggestRelatedEntitiesAction({
        title: form.title,
        context: `${form.sector} ${form.solution} ${form.summary}`,
        entityType: 'service',
        candidates: serviceOptions,
        maxSelect: 3,
      });
      if (res.selectedIds.length > 0) {
        set('services_related', Array.from(new Set([...form.services_related, ...res.selectedIds])));
        showToast(`Đã gợi ý ${res.selectedIds.length} dịch vụ liên quan phù hợp!`);
      } else {
        showToast('Không tìm thấy dịch vụ khớp với dự án này.');
      }
    } catch {
      showToast('Không thể gợi ý dịch vụ lúc này.');
    }
  };

  const handleTranslateToEn = async () => {
    if (!form.title.trim()) {
      showToast('Vui lòng nhập Tên dự án trước khi dịch.');
      return;
    }
    try {
      setIsTranslatingEn(true);
      const res = await translateFieldsAction({
        fields: {
          title: form.title,
          tagline: form.tagline,
          summary: form.summary,
          sector: form.sector,
          solution: form.solution,
          location: form.location,
          content: form.content,
          seo_title: form.seo_title,
          seo_keyword: form.seo_keyword,
          seo_description: form.seo_description,
        },
        targetLang: 'en',
      });

      const enTitle = res.translations.title || form.title;
      const enSlug = slugify(enTitle);
      setForm((prev) => ({
        ...prev,
        title_en: enTitle,
        alias_en: prev.alias_en || enSlug,
        tagline_en: res.translations.tagline || prev.tagline_en || '',
        summary_en: res.translations.summary || prev.summary_en || '',
        sector_en: res.translations.sector || prev.sector_en || '',
        solution_en: res.translations.solution || prev.solution_en || '',
        location_en: res.translations.location || prev.location_en || '',
        content_en: res.translations.content || prev.content_en || '',
        seo_title_en: res.translations.seo_title || prev.seo_title_en || enTitle,
        seo_keyword_en: res.translations.seo_keyword || prev.seo_keyword_en || '',
        seo_description_en: res.translations.seo_description || prev.seo_description_en || '',
      }));
      setEnCreatedInfo({
        enName: enTitle,
        enUrl: `/en/projects/${enSlug}`,
      });
      showToast('Đã dịch toàn bộ hồ sơ dự án sang Tiếng Anh!');
    } catch (err: any) {
      showToast(err?.message || 'Không thể dịch sang Tiếng Anh.');
    } finally {
      setIsTranslatingEn(false);
    }
  };

  const handleFieldFocus = (fieldKey: string) => {
    setTimeout(() => {
      const el =
        document.getElementById(`field-${fieldKey}`) ||
        document.querySelector(`[name="${fieldKey}"]`) ||
        document.getElementById(`field-${fieldKey}-input`);

      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });

        const highlightTarget = (
          el.tagName.toLowerCase() === 'input' || el.tagName.toLowerCase() === 'textarea'
            ? el
            : el.closest('div') || el
        ) as HTMLElement;

        highlightTarget.classList.add(
          'ring-2',
          'ring-orange-500',
          'ring-offset-2',
          'dark:ring-offset-slate-900',
          'transition-all',
          'duration-300'
        );
        setTimeout(() => {
          highlightTarget.classList.remove(
            'ring-2',
            'ring-orange-500',
            'ring-offset-2',
            'dark:ring-offset-slate-900'
          );
        }, 2200);

        const focusable =
          el instanceof HTMLInputElement ||
          el instanceof HTMLTextAreaElement ||
          el instanceof HTMLButtonElement
            ? el
            : el.querySelector<HTMLElement>('input, textarea, button, [tabindex="0"]');

        if (focusable) {
          focusable.focus();
        } else if (el instanceof HTMLElement) {
          el.setAttribute('tabindex', '-1');
          el.focus();
        }
      }
    }, 150);
  };

  const reportValidationError = (msg: string) => {
    setError(msg);
    showToast(msg, 'error');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submit = async () => {
    if (!form.title.trim()) return reportValidationError('Vui lòng nhập tên dự án.');
    if (!form.alias.trim()) return reportValidationError('Vui lòng nhập đường dẫn dự án.');
    if (form.start_year && form.end_year && form.end_year < form.start_year)
      return reportValidationError('Năm kết thúc không được nhỏ hơn năm bắt đầu.');
    setError('');
    try {
      setIsSubmitting(true);
      await onSave({
        ...form,
        title: form.title.trim(),
        alias: slugify(form.alias),
        alias_en: (form.alias_en || '').trim() || (form.title_en?.trim() ? slugify(form.title_en) : ''),
        technologies: splitLines(technologyInput),
        end_year: form.is_ongoing ? null : form.end_year,
        updated_time: new Date().toISOString(),
      });
    } catch (err: any) {
      reportValidationError(err?.message || 'Không thể lưu dự án. Vui lòng kiểm tra lại thông tin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Sticky Header Actions */}
      <header className="cms-sticky-action flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-md backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-xl bg-slate-100 p-2 text-slate-600 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer"
            title="Quay lại danh sách"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <p className="text-xs font-bold text-orange-600">DỰ ÁN</p>
            <h1 className="font-black text-slate-900 dark:text-white">
              {project ? 'Chỉnh sửa dự án' : 'Thêm dự án mới'}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CmsButton
            size="sm"
            variant="secondary"
            leadingIcon={<Eye className="h-4 w-4" />}
            disabled={isSubmitting}
            onClick={() => onPreview({ ...form, technologies: splitLines(technologyInput) })}
          >
            Xem trước
          </CmsButton>

          <CmsButton
            size="sm"
            variant="primary"
            leadingIcon={<Save className="h-4 w-4" />}
            disabled={isSubmitting}
            loading={isSubmitting}
            loadingText="Đang lưu..."
            onClick={() => void submit()}
          >
            Lưu dự án
          </CmsButton>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          <span className="mt-0.5 inline-block size-2 shrink-0 rounded-full bg-red-600" />
          <div className="min-w-0 flex-1">{error}</div>
        </div>
      )}

      {/* Primary Tabs: Metadata vs Full-Width Visual Page Builder */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="inline-flex rounded-xl p-1 bg-slate-100 border border-slate-200 gap-1">
          <button
            type="button"
            onClick={() => setEditorTab('meta')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              editorTab === 'meta'
                ? 'bg-orange-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:text-orange-600'
            }`}
          >
            <FileText className="h-4 w-4" />
            Thông tin &amp; Metadata
          </button>
          <button
            type="button"
            onClick={() => setEditorTab('builder')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              editorTab === 'builder'
                ? 'bg-orange-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:text-orange-600'
            }`}
          >
            <LayoutTemplate className="h-4 w-4" />
            Visual Page Builder
            {form.layout_mode && form.layout_mode !== 'classic' ? (
              <span
                className={`ml-1 px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                  editorTab === 'builder'
                    ? 'bg-white/20 text-white'
                    : 'bg-orange-50 text-orange-700 border border-orange-200'
                }`}
              >
                {form.layout_mode}
              </span>
            ) : null}
          </button>
        </div>
        <span className="text-xs text-slate-500">
          Chế độ hiện tại:{' '}
          <strong className="text-slate-800">
            {form.layout_mode === 'bim'
              ? 'Page Builder – BIM'
              : form.layout_mode === 'css'
                ? 'Page Builder – CSS (Net Zero)'
                : 'Bài viết RichText'}
          </strong>
        </span>
      </div>

      {editorTab === 'builder' ? (
        <ProjectPageBuilderTab
          form={form}
          technologies={splitLines(technologyInput)}
          allProjects={allProjects}
          productOptions={productOptions}
          serviceOptions={serviceOptions}
          isSubmitting={isSubmitting}
          onPreview={() => onPreview({ ...form, technologies: splitLines(technologyInput) })}
          onSave={() => void submit()}
          onBackToMeta={() => setEditorTab('meta')}
          onChangeMode={(mode: ProjectLayoutMode) => set('layout_mode', mode)}
          onChangeConfig={(loc, serialized) =>
            set(loc === 'en' ? 'layout_config_en' : 'layout_config', serialized)
          }
        />
      ) : (
      <div className="grid gap-6 xl:grid-cols-3">
        {/* Main Column */}
        <div className="min-w-0 space-y-6 xl:col-span-2">
          <BilingualTranslationPanel
            entityLabel="dự án"
            mediaFolder="projects"
            onToast={(msg, tone) => showToast(msg, tone === 'error' ? 'error' : tone === 'info' ? 'info' : 'success')}
            fields={[
              {
                key: 'title_en',
                label: 'Tên dự án (Tiếng Anh)',
                value: form.title_en || '',
                onChange: (val) => set('title_en', val),
                sourceValue: form.title,
              },
              {
                key: 'alias_en',
                label: 'Đường dẫn dự án (Tiếng Anh)',
                value: form.alias_en || '',
                onChange: (val) => set('alias_en', val),
                type: 'slug',
                autoSlugFromKey: 'title_en',
              },
              {
                key: 'tagline_en',
                label: 'Câu giới thiệu ngắn (Tiếng Anh)',
                value: form.tagline_en || '',
                onChange: (val) => set('tagline_en', val),
                sourceValue: form.tagline,
              },
              {
                key: 'sector_en',
                label: 'Lĩnh vực dự án (Tiếng Anh)',
                value: form.sector_en || '',
                onChange: (val) => set('sector_en', val),
                sourceValue: form.sector,
              },
              {
                key: 'solution_en',
                label: 'Dịch vụ / Giải pháp chính (Tiếng Anh)',
                value: form.solution_en || '',
                onChange: (val) => set('solution_en', val),
                sourceValue: form.solution,
              },
              {
                key: 'location_en',
                label: 'Địa điểm thực hiện (Tiếng Anh)',
                value: form.location_en || '',
                onChange: (val) => set('location_en', val),
                sourceValue: form.location,
              },
              {
                key: 'summary_en',
                label: 'Tóm tắt quy mô dự án (Tiếng Anh)',
                value: form.summary_en || '',
                onChange: (val) => set('summary_en', val),
                sourceValue: form.summary,
                type: 'textarea',
                rows: 3,
              },
              {
                key: 'content_en',
                label: 'Nội dung chi tiết dự án (Tiếng Anh)',
                value: form.content_en || '',
                onChange: (val) => set('content_en', val),
                sourceValue: form.content,
                type: 'richtext',
              },
              {
                key: 'seo_title_en',
                label: 'Tiêu đề hiển thị trên Google (Tiếng Anh)',
                value: form.seo_title_en || '',
                onChange: (val) => set('seo_title_en', val),
                sourceValue: form.seo_title || form.title,
                isSeo: true,
              },
              {
                key: 'seo_keyword_en',
                label: 'Từ khóa tìm kiếm (Tiếng Anh)',
                value: form.seo_keyword_en || '',
                onChange: (val) => set('seo_keyword_en', val),
                sourceValue: form.seo_keyword,
                isSeo: true,
              },
              {
                key: 'seo_description_en',
                label: 'Mô tả hiển thị trên Google (Tiếng Anh)',
                value: form.seo_description_en || '',
                onChange: (val) => set('seo_description_en', val),
                sourceValue: form.seo_description || form.summary,
                type: 'textarea',
                rows: 2,
                isSeo: true,
              },
            ]}
          >
          {/* SECTION 1: THÔNG TIN DỰ ÁN & ANCHORS */}
          <Section icon={<FileText />} title="1. Thông tin nhận diện cốt lõi">
            <div className="grid gap-4 md:grid-cols-2">
              <div id="field-title" className="md:col-span-2">
                <span className={labelClass}>Tên dự án *</span>
                <input
                  id="field-title-input"
                  name="title"
                  className={inputClass}
                  value={form.title}
                  placeholder="Ví dụ: Tư vấn ứng dụng BIM & Mô phỏng Giao thông Cầu Nhật Tân..."
                  onChange={(e) => {
                    const title = e.target.value;
                    setForm((current) => ({
                      ...current,
                      title,
                      alias: manualAlias ? current.alias : slugify(title),
                    }));
                  }}
                />
              </div>

              <div id="field-customer_name">
                <span className={labelClass}>Chủ đầu tư / Khách hàng *</span>
                <input
                  id="field-customer_name-input"
                  name="customer_name"
                  className={inputClass}
                  value={form.customer_name}
                  placeholder="Ví dụ: Ban QLDA Thăng Long, Bộ GTVT..."
                  onChange={(e) => set('customer_name', e.target.value)}
                />
              </div>

              <div id="field-sector">
                <label htmlFor="field-sector-input" className={labelClass}>
                  Lĩnh vực dự án *
                </label>
                <SearchableSelect
                  id="field-sector-input"
                  size="md"
                  options={sectorSelectOptions}
                  selectedId={form.sector}
                  onChange={(val) => set('sector', val)}
                  placeholder="Chọn lĩnh vực hoặc tạo mới..."
                  searchPlaceholder="Tìm lĩnh vực có sẵn hoặc gõ tên mới..."
                  allowCreate
                  clearable
                  createLabel={(val) => `Tạo lĩnh vực mới: "${val}"`}
                  createHelperText="Gõ tên vào ô tìm kiếm phía trên để tạo lĩnh vực mới."
                />
                {isCustomSector && (
                  <p className="mt-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                    Lĩnh vực mới — khi xuất bản sẽ tự thêm tab mới trên trang /projects.
                  </p>
                )}
              </div>

              {/* Smart Trigger Bar */}
              <div className="md:col-span-2">
                <div
                  className={`rounded-xl border p-3.5 transition-all ${
                    isAnchorsReady
                      ? 'border-orange-300 bg-orange-50/70 dark:border-orange-900/60 dark:bg-orange-950/20 shadow-xs'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/40 opacity-80'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5 max-w-lg">
                      <div className="flex items-center gap-2">
                        <Sparkles
                          className={`h-4 w-4 ${isAnchorsReady ? 'text-orange-600 dark:text-orange-400' : 'text-slate-400'}`}
                        />
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          {isAnchorsReady
                            ? 'Tự động điền gợi ý: Sẵn sàng tự động điền Tagline, Tóm tắt, Giải pháp & SEO!'
                            : 'Tự động điền gợi ý (Nhập Tên dự án, Chủ đầu tư và Lĩnh vực ở trên để mở khóa)'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {isAnchorsReady
                          ? 'AI sẽ tự động nhận diện quy mô công trình, sinh thông điệp Tagline, giải pháp kỹ thuật và bộ 3 SEO Google.'
                          : `Trạng thái: ${[Boolean(form.title.trim()), Boolean(form.customer_name.trim()), Boolean(form.sector.trim())].filter(Boolean).length}/3 trường bắt buộc.`}
                      </p>
                    </div>
                    <CmsButton
                      type="button"
                      variant={isAnchorsReady ? 'primary' : 'secondary'}
                      size="sm"
                      disabled={!isAnchorsReady || isAutoFilling}
                      loading={isAutoFilling}
                      loadingText="Đang phân tích & điền..."
                      onClick={handleSmartAutoFill}
                      leadingIcon={<Sparkles className="h-4 w-4" />}
                    >
                      Tự động điền phần còn lại với AI
                    </CmsButton>
                  </div>
                </div>
              </div>

              <div>
                <span className={labelClass}>Đường dẫn (Alias) *</span>
                <input
                  className={inputClass}
                  value={form.alias}
                  onChange={(e) => {
                    setManualAlias(true);
                    set('alias', e.target.value);
                  }}
                />
              </div>

              <div>
                <span className={labelClass}>Địa điểm thực hiện</span>
                <input
                  className={inputClass}
                  value={form.location}
                  placeholder="Ví dụ: Hà Nội, Đà Nẵng, Quốc lộ 1A..."
                  onChange={(e) => set('location', e.target.value)}
                />
              </div>

              <div className="md:col-span-2">
                <span className={labelClass}>Câu giới thiệu / Tagline</span>
                <input
                  className={inputClass}
                  value={form.tagline}
                  placeholder="Thông điệp ngắn nổi bật của công trình..."
                  onChange={(e) => set('tagline', e.target.value)}
                />
              </div>

              <div id="field-summary" className="md:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <span className={labelClass}>Mô tả tóm tắt quy mô</span>
                  <AiMagicWand
                    label="Tóm tắt từ bài viết"
                    title="Tự động đọc nội dung chi tiết và tóm tắt quy mô dự án"
                    onTrigger={handleAiSummary}
                    disabled={!form.title.trim() && !form.content.trim()}
                  />
                </div>
                <textarea
                  id="field-summary-input"
                  name="summary"
                  rows={3}
                  className={inputClass}
                  value={form.summary}
                  placeholder="Tóm tắt 1-2 câu ngắn gọn về quy mô và đóng góp của giải pháp CIC..."
                  onChange={(e) => set('summary', e.target.value)}
                />
              </div>
            </div>
          </Section>

          {/* SECTION 2: NỘI DUNG CHI TIẾT */}
          <Section
            id="field-content"
            icon={<FileText />}
            title="2. Nội dung chi tiết & Hồ sơ năng lực"
            action={
              <AiMagicWand
                label="Tạo khung hồ sơ dự án"
                title="Tạo khung dàn bài dự án chuẩn (Quy mô công trình, Thách thức kỹ thuật & Hiệu quả đạt được)"
                onTrigger={handleAiOutline}
                disabled={!form.title.trim()}
              />
            }
          >
            <RichTextEditor
              value={form.content}
              onChange={(value) => set('content', value)}
              minHeight="380px"
              allowedEmbeds={['cta', 'form', 'video']}
              mediaFolder="projects"
            />
          </Section>

          {/* SECTION 3: MEDIA */}
          <Section id="field-image" icon={<Image />} title="3. Hình ảnh công trình">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Ảnh đại diện dự án" wide>
                <ImagePickerField
                  value={form.image}
                  onChange={(image) => set('image', image)}
                  onPickFromMedia={() => setMediaPickerOpen(true)}
                />
              </Field>
            </div>
          </Section>

          {/* SECTION 4: NỘI DUNG LIÊN QUAN */}
          <Section icon={<Link2 />} title="4. Nội dung liên quan">
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className={labelClass}>Sản phẩm / Phần mềm liên quan</span>
                  <AiMagicWand
                    label="Gợi ý sản phẩm"
                    title="AI tự động phân tích tiêu đề & giải pháp để đề xuất phần mềm liên quan"
                    onTrigger={handleAiRelatedProducts}
                    disabled={!form.title.trim() || productOptions.length === 0}
                  />
                </div>
                <SearchableMultiSelect
                  options={productOptions}
                  selectedIds={form.products_related}
                  onChange={(ids) => set('products_related', ids)}
                  placeholder="Chọn sản phẩm liên quan..."
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className={labelClass}>Dịch vụ liên quan</span>
                  <AiMagicWand
                    label="Gợi ý dịch vụ"
                    title="AI tự động phân tích để đề xuất dịch vụ kỹ thuật liên quan"
                    onTrigger={handleAiRelatedServices}
                    disabled={!form.title.trim() || serviceOptions.length === 0}
                  />
                </div>
                <SearchableMultiSelect
                  options={serviceOptions}
                  selectedIds={form.services_related}
                  onChange={(ids) => set('services_related', ids)}
                  placeholder="Chọn dịch vụ liên quan..."
                />
              </div>
            </div>
          </Section>
          </BilingualTranslationPanel>
        </div>

        {/* Aside Sidebar */}
        <aside className="space-y-6">
          {/* Trạng thái chất lượng xuất bản */}
          <ContentQualityPanel
            title="Trạng thái xuất bản"
            onFieldFocus={handleFieldFocus}
            checks={[
              {
                label: 'Tên dự án',
                passed: Boolean(form.title.trim()),
                required: true,
                group: 'content',
                fieldKey: 'title',
              },
              {
                label: 'Chủ đầu tư / Khách hàng',
                passed: Boolean(form.customer_name.trim()),
                required: true,
                group: 'classification',
                fieldKey: 'customer_name',
              },
              {
                label: 'Lĩnh vực công trình',
                passed: Boolean(form.sector.trim()),
                required: true,
                group: 'classification',
                fieldKey: 'sector',
              },
              {
                label: 'Mô tả tóm tắt quy mô',
                passed: form.summary.trim().length >= 20,
                required: true,
                group: 'content',
                fieldKey: 'summary',
              },
              {
                label: 'Nội dung hồ sơ chi tiết',
                passed: form.content.replace(/<[^>]+>/g, '').trim().length > 30,
                required: true,
                group: 'content',
                fieldKey: 'content',
              },
              {
                label: 'Ảnh đại diện dự án',
                passed: Boolean(form.image),
                required: true,
                group: 'media',
                fieldKey: 'image',
              },
              {
                label: 'SEO Title & Description',
                passed: Boolean(form.seo_title.trim() && form.seo_description.trim()),
                required: false,
                group: 'seo',
                fieldKey: 'seo_title',
              },
              {
                label: 'Giải pháp & Công nghệ',
                passed: Boolean(form.solution.trim() || technologyInput.trim()),
                required: false,
                group: 'business',
                fieldKey: 'technologies',
              },
            ]}
          />

          {/* Factsheet kỹ thuật */}
          <Section icon={<Search />} title="Phân loại & Factsheet">
            <div className="space-y-4">
              <div id="field-solution">
                <Field label="Dịch vụ / Giải pháp chính">
                  <input
                    id="field-solution-input"
                    className={inputClass}
                    value={form.solution}
                    placeholder="VD: Mô hình hóa BIM & Đo dao động"
                    onChange={(e) => set('solution', e.target.value)}
                  />
                </Field>
              </div>

              <div id="field-technologies">
                <Field label="Công nghệ & Tiêu chuẩn áp dụng">
                  <textarea
                    id="field-technologies-input"
                    rows={4}
                    className={inputClass}
                    value={technologyInput}
                    onChange={(e) => setTechnologyInput(e.target.value)}
                    placeholder="Mỗi dòng một công nghệ/tiêu chuẩn (VD: TCVN 11823, SAP2000, BIM)"
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Năm bắt đầu">
                  <input
                    type="number"
                    className={inputClass}
                    value={form.start_year ?? ''}
                    onChange={(e) =>
                      set('start_year', e.target.value ? Number(e.target.value) : null)
                    }
                  />
                </Field>
                <Field label="Năm kết thúc">
                  <input
                    type="number"
                    disabled={form.is_ongoing}
                    className={inputClass}
                    value={form.end_year ?? ''}
                    onChange={(e) =>
                      set('end_year', e.target.value ? Number(e.target.value) : null)
                    }
                  />
                </Field>
              </div>

              <Check
                label="Đang triển khai"
                checked={form.is_ongoing}
                onChange={(checked) =>
                  setForm((current) => ({
                    ...current,
                    is_ongoing: checked,
                    end_year: checked ? null : current.end_year,
                  }))
                }
              />
            </div>
          </Section>

          {/* Hiển thị & Ghim nổi bật */}
          <Section icon={<BriefcaseBusiness />} title="Hiển thị & Ghim nổi bật">
            <div className="space-y-3">
              <CmsFormFeaturedPinCard
                itemNoun="dự án"
                isFeatured={form.is_featured}
                onToggleFeatured={(next) => {
                  set('is_featured', next);
                  set('ordering', next ? 1 : 50);
                }}
                otherFeaturedCount={featuredCount}
                maxSlots={FEATURED_CONTENT_LIMITS.project}
                roleDescription={
                  <>
                    Thứ tự tự động: <strong>#1</strong> làm Dự án Tiêu biểu lớn (Full Card) ngoài Trang chủ &amp; đầu trang{' '}
                    <code>/projects</code>, <strong>#2–#4</strong> hiển thị tại 3 thẻ Dự án Tiêu biểu kế tiếp.
                  </>
                }
                onOpenFeaturedModal={onOpenFeaturedModal}
              />
            </div>
          </Section>

          {/* Cấu hình SEO */}
          <CmsSeoFieldsCard
            id="field-seo_title"
            heading="Cấu hình SEO Google"
            descriptionRows={3}
            seoTitle={form.seo_title}
            seoKeyword={form.seo_keyword}
            seoDescription={form.seo_description}
            onChangeSeoTitle={(v) => set('seo_title', v)}
            onChangeSeoKeyword={(v) => set('seo_keyword', v)}
            onChangeSeoDescription={(v) => set('seo_description', v)}
            onAiOptimize={handleAiSeo}
            aiDisabled={!form.title.trim()}
          />
        </aside>
      </div>
      )}

      {mediaPickerOpen && (
        <PageMediaPickerModal
          currentId={form.image}
          defaultFolder="projects"
          returnValue="url"
          onClose={() => setMediaPickerOpen(false)}
          onConfirm={(mediaUrl) => set('image', mediaUrl)}
        />
      )}

      {/* AI Project Outline Confirm Modal */}
      <CmsConfirmModal
        isOpen={!!pendingOutlineHtml}
        title="Thay thế nội dung bằng Hồ sơ năng lực AI?"
        description="Nội dung hiện tại sẽ được thay thế bằng Khung hồ sơ năng lực chuẩn của AI. Bạn có muốn tiếp tục?"
        confirmLabel="Thay thế nội dung"
        variant="warning"
        zIndex="z-[80]"
        onClose={() => setPendingOutlineHtml(null)}
        onConfirm={() => {
          if (pendingOutlineHtml) {
            set('content', pendingOutlineHtml);
            setPendingOutlineHtml(null);
            showToast('Đã tạo khung hồ sơ năng lực dự án chuẩn!');
          }
        }}
      />
    </div>
  );
};

const ImagePickerField: React.FC<{
  value: string;
  onChange: (value: string) => void;
  onPickFromMedia: () => void;
}> = ({ value, onChange, onPickFromMedia }) => {
  const [fileError, setFileError] = useState('');

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return setFileError('Vui lòng chọn đúng định dạng ảnh.');
    if (file.size > 10 * 1024 * 1024) return setFileError('Ảnh không được vượt quá 10 MB.');

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result);
        setFileError('');
      }
    };
    reader.onerror = () => setFileError('Không thể đọc tệp ảnh. Vui lòng chọn lại.');
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
        {value ? (
          <div className="relative">
            <img src={value} alt="Xem trước ảnh đại diện dự án" className="aspect-[16/7] w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange('')}
              className="absolute right-2 top-2 rounded-lg bg-slate-950/75 p-1.5 text-white transition hover:bg-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 cursor-pointer"
              aria-label="Bỏ ảnh đã chọn"
            >
              <X className="size-4" />
            </button>
          </div>
        ) : (
          <div className="flex min-h-32 flex-col items-center justify-center gap-2 px-4 py-6 text-xs text-slate-500">
            <Image className="size-7 text-orange-500" />
            <span>Chưa chọn ảnh đại diện</span>
            <span className="text-[11px] text-slate-400">JPG, PNG, GIF hoặc WebP · tối đa 10 MB</span>
          </div>
        )}
        <div className="grid border-t border-slate-200 sm:grid-cols-2 dark:border-slate-700">
          <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 bg-orange-600 px-3 py-2.5 text-xs font-bold text-white transition-colors hover:bg-orange-700 focus-within:outline-2 focus-within:outline-offset-[-2px] focus-within:outline-orange-300">
            <Upload className="size-4" />
            {value ? 'Tải ảnh khác từ máy' : 'Tải ảnh từ máy'}
            <input type="file" accept="image/*" onChange={handleFileChange} className="sr-only" />
          </label>
          <button
            type="button"
            onClick={onPickFromMedia}
            className="flex min-h-11 items-center justify-center gap-2 px-3 py-2.5 text-xs font-bold text-orange-600 transition-colors hover:bg-orange-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-orange-500 dark:hover:bg-orange-950/20 cursor-pointer"
          >
            <Images className="size-4" />
            Chọn từ Thư viện Media
          </button>
        </div>
      </div>
      {fileError && (
        <p className="text-xs font-semibold text-red-600" role="alert">
          {fileError}
        </p>
      )}
    </div>
  );
};

const Section: React.FC<{
  id?: string;
  icon: React.ReactNode;
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}> = ({ id, icon, title, action, children }) => (
  <section
    id={id}
    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
  >
    <div className="mb-4 flex items-center justify-between flex-wrap gap-2">
      <h2 className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
        <span className="text-orange-600 [&>svg]:size-4">{icon}</span>
        {title}
      </h2>
      {action}
    </div>
    {children}
  </section>
);

const Field: React.FC<{ label: string; wide?: boolean; children: React.ReactNode }> = ({
  label,
  wide,
  children,
}) => (
  <label className={wide ? 'block md:col-span-2' : 'block'}>
    <span className={labelClass}>{label}</span>
    {children}
  </label>
);

const Check: React.FC<{
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}> = ({ label, checked, onChange }) => (
  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="size-4 accent-orange-600"
    />
    {label}
  </label>
);
