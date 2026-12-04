import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import React, { useState } from 'react';
import {
  ArrowLeft,
  Eye,
  FileText,
  Image as ImageIcon,
  Link2,
  Save,
  Search,
  Send,
  Star,
  X,
  AlertCircle,
  Sparkles,
  RotateCcw,
  Globe,
  ExternalLink,
} from 'lucide-react';
import { CmsButton } from '@/shared/ui/cms/CmsButton';
import { CmsConfirmModal } from '@/shared/ui/cms';
import { ContentQualityPanel } from '../../components/ContentQualityPanel';
import { BilingualTranslationPanel } from '@/cms/components/BilingualTranslationPanel';
import { CmsFormFeaturedPinCard } from '@/cms/components/ui/CmsFormFeaturedPinCard';
import { CmsSeoFieldsCard } from '@/cms/components/ui/CmsSeoFieldsCard';
import {
  formatVietnamScheduleLabel,
  isLocalDateTimeInFuture,
  toVietnamDateTimeLocalValue,
  toVietnamIsoTimestamp,
} from '@/features/news/scheduleUtils';
import { SearchableMultiSelect, SearchableSelect } from '../../components/SearchableSelect';
import { RichTextEditor } from '../static_pages/RichTextEditor';
import { PageMediaPickerModal } from '../static_pages/PageMediaPickerModal';
import type { CmsMediaPickerItem } from '../../data/MediaPickerDataSource';
import { ProductFileInput } from '../products/ProductFileInput';
import type { NewsArticle, NewsCategory, RelatedProductItem } from './types';
import { NEWS_PLACEMENT_LIMITS } from './newsPlacementPolicy';
import type { CmsLocale } from '../../data/CmsDataSource';
import { normalizeMediaUrl } from '@/shared/lib/content';
import { ArticlePreviewModal } from './components/ArticlePreviewModal';
import { extractTocItems } from '@/web/features/news/utils/tocHelper';
import { AiMagicWand } from '@/features/ai-operator/components/AiMagicWand';
import {
  generateSeoAction,
  generateSummaryAction,
  extractTagsAction,
  generateOutlineAction,
  suggestRelatedProductsForNewsAction,
  suggestRelatedNewsAction,
} from '@/features/ai-operator/server/shared-actions';
import { translateAndCreateEnNewsAction } from '@/features/news/server/actions';

interface NewsFormViewProps {
  articleToEdit: NewsArticle | null;
  categories: NewsCategory[];
  relatedArticles: NewsArticle[];
  relatedProducts: RelatedProductItem[];
  mediaImages: CmsMediaPickerItem[];
  placementCounts: { featured: number; homepage: number };
  locale: CmsLocale;
  onSave: (data: Partial<NewsArticle>) => void | Promise<void>;
  onCancel: () => void;
  onMessage?: (message: string, type?: 'success' | 'error' | 'info') => void;
  onOpenFeaturedModal?: () => void;
}

const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9 -]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

const inputClass =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-white';
const labelClass = 'mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300';

export const NewsFormView: React.FC<NewsFormViewProps> = ({
  articleToEdit,
  categories,
  relatedArticles,
  relatedProducts,
  mediaImages,
  placementCounts,
  locale,
  onSave,
  onCancel,
  onMessage,
  onOpenFeaturedModal,
}) => {
  const [title, setTitle] = useState(articleToEdit?.title || '');
  const [alias, setAlias] = useState(articleToEdit?.alias || '');
  const [manualAlias, setManualAlias] = useState(false);
  const [otherLanguages1, setOtherLanguages1] = useState(articleToEdit?.other_languages1 || '');
  const [categoryId, setCategoryId] = useState(articleToEdit?.category_id || categories[0]?.id || '');
  const [ordering, setOrdering] = useState(articleToEdit?.ordering || 1);
  const [image, setImage] = useState(articleToEdit?.image || '');
  const [tawkTo, setTawkTo] = useState(articleToEdit?.tawk_to || '');
  const [fileUpload, setFileUpload] = useState(articleToEdit?.file_upload || '');
  const [video, setVideo] = useState(articleToEdit?.video || '');
  const [tagsText, setTagsText] = useState(
    Array.isArray(articleToEdit?.tags) ? articleToEdit.tags.join(', ') : articleToEdit?.tags || ''
  );
  const [content, setContent] = useState(articleToEdit?.content || '');
  const [newsRelated, setNewsRelated] = useState<string[]>(articleToEdit?.news_related || []);
  const [productsRelated, setProductsRelated] = useState<string[]>(articleToEdit?.products_related || []);
  const [isHot, setIsHot] = useState(articleToEdit?.is_hot ?? false);
  const [showInHomepage, setShowInHomepage] = useState(articleToEdit?.show_in_homepage ?? false);
  const [createdTime, setCreatedTime] = useState(() => toVietnamDateTimeLocalValue(articleToEdit?.start_time));
  const [endTime, setEndTime] = useState(() => (articleToEdit?.end_time ? toVietnamDateTimeLocalValue(articleToEdit.end_time) : ''));
  const [summary, setSummary] = useState(articleToEdit?.summary || '');
  const [seoTitle, setSeoTitle] = useState(articleToEdit?.seo_title || '');
  const [seoKeyword, setSeoKeyword] = useState(articleToEdit?.seo_keyword || '');
  const [seoDescription, setSeoDescription] = useState(articleToEdit?.seo_description || '');
  const [titleEn, setTitleEn] = useState(articleToEdit?.title_en || '');
  const [aliasEn, setAliasEn] = useState(articleToEdit?.alias_en || '');
  const [summaryEn, setSummaryEn] = useState(articleToEdit?.summary_en || '');
  const [contentEn, setContentEn] = useState(articleToEdit?.content_en || '');
  const [seoTitleEn, setSeoTitleEn] = useState(articleToEdit?.seo_title_en || '');
  const [seoKeywordEn, setSeoKeywordEn] = useState(articleToEdit?.seo_keyword_en || '');
  const [seoDescriptionEn, setSeoDescriptionEn] = useState(articleToEdit?.seo_description_en || '');
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittingType, setSubmittingType] = useState<'draft' | 'publish' | null>(null);
  const [formError, setFormError] = useState('');
  const selectedImage = mediaImages.find((asset) => asset.id === image || asset.url === image);

  // Tự động điền State
  const isAnchorsReady = Boolean(title.trim()) && Boolean(categoryId);
  const [isAutoFilling, setIsAutoFilling] = useState(false);
  const [hasAiAutoFilled, setHasAiAutoFilled] = useState(false);
  const [isTranslatingEn, setIsTranslatingEn] = useState(false);
  const [enCreatedInfo, setEnCreatedInfo] = useState<{ enName: string; enUrl: string } | null>(null);
  const [undoSnapshot, setUndoSnapshot] = useState<{
    alias: string;
    otherLanguages1: string;
    summary: string;
    tagsText: string;
    seoTitle: string;
    seoKeyword: string;
    seoDescription: string;
    newsRelated: string[];
    productsRelated: string[];
    content: string;
  } | null>(null);

  const selectedCategory = categories.find((c) => c.id === categoryId);
  const isShareholderSelected = Boolean(
    selectedCategory &&
      (selectedCategory.id === '11' ||
        /co-dong|bao-cao|dieu-le/i.test(selectedCategory.alias || '') ||
        /cổ đông|báo cáo|điều lệ/i.test(selectedCategory.name || ''))
  );

  const getCategoryName = () => selectedCategory?.name || '';

  // 1-Click Smart Auto-Fill
  const handleSmartAutoFill = async () => {
    if (!isAnchorsReady || isAutoFilling) return;
    setFormError('');
    try {
      setIsAutoFilling(true);
      // Save current state for undo
      setUndoSnapshot({
        alias,
        otherLanguages1,
        summary,
        tagsText,
        seoTitle,
        seoKeyword,
        seoDescription,
        newsRelated: [...newsRelated],
        productsRelated: [...productsRelated],
        content,
      });

      const categoryName = getCategoryName();
      const contentContext = content.trim() ? content : `${title}. Chuyên mục công nghệ: ${categoryName}`;

      if (!alias.trim() && !manualAlias) setAlias(slugify(title));
      if (!otherLanguages1.trim()) setOtherLanguages1(`/en/news/${slugify(title)}`);

      // Parallel AI execution: Summary + Tags + SEO + Related Products + Related News
      const [summaryRes, tagsRes, seoRes, relRes, relNewsRes] = await Promise.all([
        (!summary.trim())
          ? generateSummaryAction({
              title,
              categoryName,
              content: contentContext,
              maxLength: 220,
            }).catch((err) => {
              console.warn('AI Summary failed:', err);
              return { summary: '' };
            })
          : Promise.resolve({ summary: '' }),
        (!tagsText.trim())
          ? extractTagsAction({
              title,
              content: contentContext,
              count: 6,
            }).catch((err) => {
              console.warn('AI Tags failed:', err);
              return { tags: [] };
            })
          : Promise.resolve({ tags: [] }),
        (!seoTitle.trim() || !seoDescription.trim())
          ? generateSeoAction({
              title,
              categoryName,
              content: contentContext,
              moduleType: 'news',
            }).catch((err) => {
              console.warn('AI SEO failed:', err);
              return { seo_title: '', seo_description: '', seo_keyword: '' };
            })
          : Promise.resolve({ seo_title: '', seo_description: '', seo_keyword: '' }),
        (productsRelated.length === 0 && relatedProducts.length > 0)
          ? suggestRelatedProductsForNewsAction({
              title,
              categoryName,
              content: contentContext,
              candidateProducts: relatedProducts.map((p) => ({ id: p.id, name: p.name })),
            }).catch((err) => {
              console.warn('AI Related Products failed:', err);
              return { selectedProductIds: [] };
            })
          : Promise.resolve({ selectedProductIds: [] }),
        (newsRelated.length === 0 && relatedArticles.length > 0)
          ? suggestRelatedNewsAction({
              title,
              categoryName,
              summary,
              content: contentContext,
              candidateArticles: relatedArticles.map((a) => ({
                id: a.id,
                title: a.title,
                categoryName: categories.find((c) => c.id === a.category_id)?.name,
              })),
              currentArticleId: articleToEdit?.id,
            }).catch((err) => {
              console.warn('AI Related News failed:', err);
              return { selectedNewsIds: [] };
            })
          : Promise.resolve({ selectedNewsIds: [] }),
      ]);

      if (summaryRes.summary) setSummary(summaryRes.summary);
      if (tagsRes.tags.length > 0) setTagsText(tagsRes.tags.join(', '));
      if (seoRes.seo_title) setSeoTitle(seoRes.seo_title);
      if (seoRes.seo_description) setSeoDescription(seoRes.seo_description);
      if (seoRes.seo_keyword) setSeoKeyword(seoRes.seo_keyword);
      if (relRes.selectedProductIds?.length > 0) {
        setProductsRelated((prev) => Array.from(new Set([...prev, ...relRes.selectedProductIds])));
      }
      if (relNewsRes.selectedNewsIds?.length > 0) {
        setNewsRelated((prev) => Array.from(new Set([...prev, ...relNewsRes.selectedNewsIds])));
      }

      setHasAiAutoFilled(true);
      onMessage?.('Đã tự động điền Tóm tắt, Bộ 3 SEO, Tags, Gợi ý sản phẩm và Tin tức liên quan!', 'success');
    } catch (err) {
      setFormError(sanitizeCmsErrorMessage(err, 'Lỗi khi chạy Tự động điền'));
    } finally {
      setIsAutoFilling(false);
    }
  };

  // Undo AI Auto-Fill
  const handleUndoAutoFill = () => {
    if (!undoSnapshot) return;
    setAlias(undoSnapshot.alias);
    setOtherLanguages1(undoSnapshot.otherLanguages1);
    setSummary(undoSnapshot.summary);
    setTagsText(undoSnapshot.tagsText);
    setSeoTitle(undoSnapshot.seoTitle);
    setSeoKeyword(undoSnapshot.seoKeyword);
    setSeoDescription(undoSnapshot.seoDescription);
    setNewsRelated(undoSnapshot.newsRelated);
    setProductsRelated(undoSnapshot.productsRelated);
    setContent(undoSnapshot.content);
    setHasAiAutoFilled(false);
    onMessage?.('Đã hoàn tác dữ liệu về ban đầu.', 'info');
  };

  // Translate to English & Create EN Draft
  const handleTranslateToEn = async () => {
    if (!title.trim()) {
      onMessage?.('Vui lòng nhập Tiêu đề bài viết trước khi dịch sang tiếng Anh.', 'info');
      return;
    }
    setIsTranslatingEn(true);
    try {
      const res = await translateAndCreateEnNewsAction({
        sourceNewsId: articleToEdit?.id ?? null,
        title,
        summary,
        content,
        seo_title: seoTitle,
        seo_description: seoDescription,
        seo_keyword: seoKeyword,
        tags: tagsText.split(',').map((t) => t.trim()).filter(Boolean),
        categoryId,
        image,
        video,
        fileUpload,
        newsRelated,
        productsRelated,
        isHot,
        showInHomepage,
        ordering: Number(ordering) || 1,
        startTime: createdTime,
        endTime,
      });

      setOtherLanguages1(res.enUrl);
      if (res.title_en) setTitleEn(res.title_en);
      if (res.alias_en) setAliasEn(res.alias_en);
      if (res.summary_en) setSummaryEn(res.summary_en);
      if (res.content_en) setContentEn(res.content_en);
      if (res.seo_title_en) setSeoTitleEn(res.seo_title_en);
      if (res.seo_keyword_en) setSeoKeywordEn(res.seo_keyword_en);
      if (res.seo_description_en) setSeoDescriptionEn(res.seo_description_en);
      setEnCreatedInfo({ enName: res.enTitle, enUrl: res.enUrl });
      onMessage?.('Đã dịch toàn bộ bài viết sang Tiếng Anh thành công!', 'success');
    } catch (err: unknown) {
      onMessage?.(sanitizeCmsErrorMessage(err, 'Có lỗi khi dịch sang Tiếng Anh.'), 'error');
    } finally {
      setIsTranslatingEn(false);
    }
  };

  // Individual Magic Wand Handlers
  const handleAiSummary = async () => {
    if (!title.trim() && !content.trim()) return;
    try {
      const res = await generateSummaryAction({
        title,
        categoryName: getCategoryName(),
        content,
        maxLength: 220,
      });
      if (res.summary) {
        setSummary(res.summary);
        onMessage?.('Đã tạo tóm tắt bài viết thành công!', 'success');
      }
    } catch (err) {
      setFormError(sanitizeCmsErrorMessage(err, 'Không thể tạo tóm tắt AI'));
    }
  };

  const [showOutlineConfirm, setShowOutlineConfirm] = useState(false);

  const executeAiOutline = async (append = false) => {
    try {
      const res = await generateOutlineAction({ title, moduleType: 'news' });
      if (append) {
        setContent((prev) => `${prev}<br/><hr/><br/>${res.outlineHtml}`);
      } else {
        setContent(res.outlineHtml);
      }
      setShowOutlineConfirm(false);
      onMessage?.('Đã tạo khung dàn ý bài viết chuẩn B2B!', 'success');
    } catch (err) {
      setFormError(sanitizeCmsErrorMessage(err, 'Không thể tạo dàn ý AI'));
    }
  };

  const handleAiOutline = async () => {
    if (!title.trim()) return;
    const cleanLen = content.replace(/<[^>]*>?/gm, '').trim().length;
    if (cleanLen > 30) {
      setShowOutlineConfirm(true);
      return;
    }
    await executeAiOutline(false);
  };

  const handleAiTags = async () => {
    if (!title.trim()) return;
    try {
      const res = await extractTagsAction({ title, content, count: 6 });
      if (res.tags?.length > 0) {
        setTagsText(res.tags.join(', '));
        onMessage?.('Đã bóc tách thẻ Tags kỹ thuật!', 'success');
      }
    } catch (err) {
      setFormError(sanitizeCmsErrorMessage(err, 'Không thể tạo Tags AI'));
    }
  };

  const handleAiSeo = async () => {
    if (!title.trim()) return;
    try {
      const res = await generateSeoAction({
        title,
        categoryName: getCategoryName(),
        content,
        moduleType: 'news',
      });
      if (res.seo_title) setSeoTitle(res.seo_title);
      if (res.seo_description) setSeoDescription(res.seo_description);
      if (res.seo_keyword) setSeoKeyword(res.seo_keyword);
      onMessage?.('Đã tối ưu bộ 3 thẻ SEO Google!', 'success');
    } catch (err) {
      setFormError(sanitizeCmsErrorMessage(err, 'Không thể tối ưu SEO AI'));
    }
  };

  const handleAiRelatedProducts = async () => {
    if (!title.trim() || relatedProducts.length === 0) return;
    try {
      const res = await suggestRelatedProductsForNewsAction({
        title,
        categoryName: getCategoryName(),
        content,
        candidateProducts: relatedProducts.map((p) => ({ id: p.id, name: p.name })),
      });
      if (res.selectedProductIds?.length > 0) {
        setProductsRelated((prev) => Array.from(new Set([...prev, ...res.selectedProductIds])));
        onMessage?.(`Đã gợi ý ${res.selectedProductIds.length} sản phẩm liên quan!`, 'success');
      } else {
        onMessage?.('Không tìm thấy sản phẩm phù hợp với chủ đề bài viết này.', 'info');
      }
    } catch (err) {
      setFormError(sanitizeCmsErrorMessage(err, 'Không thể gợi ý sản phẩm AI'));
    }
  };

  const handleAiRelatedNews = async () => {
    if (!title.trim() || relatedArticles.length === 0) return;
    try {
      const res = await suggestRelatedNewsAction({
        title,
        categoryName: getCategoryName(),
        summary,
        content,
        candidateArticles: relatedArticles.map((a) => ({
          id: a.id,
          title: a.title,
          categoryName: categories.find((c) => c.id === a.category_id)?.name,
        })),
        currentArticleId: articleToEdit?.id,
      });
      if (res.selectedNewsIds?.length > 0) {
        setNewsRelated((prev) => Array.from(new Set([...prev, ...res.selectedNewsIds])));
        onMessage?.(`Đã gợi ý ${res.selectedNewsIds.length} bài viết tin tức liên quan!`, 'success');
      } else {
        onMessage?.('Không tìm thấy bài viết tin tức phù hợp với chủ đề này.', 'info');
      }
    } catch (err) {
      setFormError(sanitizeCmsErrorMessage(err, 'Không thể gợi ý tin liên quan AI'));
    }
  };

  const save = async (nextPublished: boolean) => {
    setFormError('');
    if (!title.trim() || !categoryId) {
      const msg = 'Vui lòng nhập tiêu đề và chọn danh mục.';
      setFormError(msg);
      onMessage?.(msg, 'error');
      return;
    }
    try {
      setIsSubmitting(true);
      setSubmittingType(nextPublished ? 'publish' : 'draft');
      await onSave({
        title,
        alias: (alias.trim() || slugify(title) || `tin-tuc-${Date.now()}`).replace(/\s+/g, '-'),
        other_languages1: otherLanguages1,
        category_id: categoryId,
        ordering: Number(ordering) || 1,
        image,
        tawk_to: tawkTo,
        file_upload: fileUpload,
        tags: tagsText.split(',').map((item) => item.trim()).filter(Boolean),
        content,
        video,
        news_related: newsRelated,
        products_related: productsRelated,
        published: nextPublished,
        is_hot: isHot,
        show_in_homepage: showInHomepage,
        start_time: toVietnamIsoTimestamp(createdTime),
        end_time: endTime ? toVietnamIsoTimestamp(endTime) : '',
        summary,
        seo_title: seoTitle,
        seo_keyword: seoKeyword,
        seo_description: seoDescription,
        title_en: titleEn.trim(),
        alias_en: aliasEn.trim() || (titleEn.trim() ? slugify(titleEn) : ''),
        summary_en: summaryEn.trim(),
        content_en: contentEn.trim(),
        seo_title_en: seoTitleEn.trim(),
        seo_keyword_en: seoKeywordEn.trim(),
        seo_description_en: seoDescriptionEn.trim(),
      });
    } catch (error) {
      setFormError(sanitizeCmsErrorMessage(error, 'Không thể lưu bài viết. Vui lòng kiểm tra lại thông tin.'));
    } finally {
      setIsSubmitting(false);
      setSubmittingType(null);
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

        const highlightTarget = (el.tagName.toLowerCase() === 'input' || el.tagName.toLowerCase() === 'textarea'
          ? el
          : el.closest('section') || el) as HTMLElement;

        highlightTarget.classList.add('ring-2', 'ring-orange-500', 'ring-offset-2', 'dark:ring-offset-slate-900', 'transition-all', 'duration-300');
        setTimeout(() => {
          highlightTarget.classList.remove('ring-2', 'ring-orange-500', 'ring-offset-2', 'dark:ring-offset-slate-900');
        }, 2200);

        const focusable =
          el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLButtonElement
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

  return (
    <div className="space-y-5 pb-16">
      {/* Header Sticky Action Bar */}
      <header className="cms-sticky-action flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-md backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer"
            aria-label="Quay lại danh sách"
            title="Quay lại danh sách"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Quay lại</span>
          </button>
          <div>
            <p className="text-xs font-bold text-orange-600">TIN TỨC</p>
            <h1 className="font-black dark:text-white">{articleToEdit ? 'Chỉnh sửa tin tức' : 'Thêm tin tức'}</h1>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {!isShareholderSelected && (
            <CmsButton
              variant="secondary"
              size="sm"
              leadingIcon={<Eye className="h-4 w-4" />}
              disabled={isSubmitting}
              onClick={() => setPreviewOpen(true)}
            >
              Xem trước
            </CmsButton>
          )}
          <CmsButton
            variant="secondary"
            size="sm"
            leadingIcon={<Save className="h-4 w-4" />}
            loading={isSubmitting && submittingType === 'draft'}
            loadingText="Đang lưu..."
            disabled={isSubmitting}
            onClick={() => void save(false)}
          >
            Lưu nháp
          </CmsButton>
          <CmsButton
            variant="primary"
            size="sm"
            leadingIcon={<Send className="h-4 w-4" />}
            loading={isSubmitting && submittingType === 'publish'}
            loadingText={isLocalDateTimeInFuture(createdTime) ? 'Đang hẹn giờ...' : 'Đang xuất bản...'}
            disabled={isSubmitting}
            onClick={() => void save(true)}
          >
            {isLocalDateTimeInFuture(createdTime) ? 'Hẹn giờ xuất bản' : 'Xuất bản'}
          </CmsButton>
        </div>
      </header>

      {/* Undo Notification Banner */}
      {hasAiAutoFilled && (
        <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/90 dark:bg-emerald-950/40 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs shadow-2xs animate-in fade-in duration-150">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-slate-900 dark:text-white">
                Đã hoàn tất: Đã tự động điền Tóm tắt, Bộ 3 SEO, Thẻ Tags và Gợi ý sản phẩm liên quan.
              </span>
              <span className="text-slate-600 dark:text-slate-400 ml-2 hidden sm:inline">
                (Hình ảnh đại diện và bài viết của bạn được bảo toàn 100%)
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleUndoAutoFill}
            className="px-3 py-1.5 font-bold rounded-lg bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Hoàn tác về ban đầu
          </button>
        </div>
      )}

      {/* Error Alert */}
      {formError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 size-5 shrink-0" />
          <div className="min-w-0 flex-1">{formError}</div>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
        {/* Main Column */}
        <main className="min-w-0 space-y-5">
          <BilingualTranslationPanel
            entityLabel={isShareholderSelected ? 'tài liệu cổ đông' : 'bài viết tin tức'}
            onToast={onMessage}
            fields={
              isShareholderSelected
                ? [
                    {
                      key: 'title_en',
                      label: 'Tiêu đề tài liệu (Tiếng Anh)',
                      value: titleEn,
                      onChange: setTitleEn,
                      sourceValue: title,
                    },
                    {
                      key: 'summary_en',
                      label: 'Mô tả ngắn (Tiếng Anh)',
                      value: summaryEn,
                      onChange: setSummaryEn,
                      sourceValue: summary,
                      type: 'textarea',
                      rows: 3,
                    },
                  ]
                : [
                    {
                      key: 'title_en',
                      label: 'Tiêu đề bài viết (Tiếng Anh)',
                      value: titleEn,
                      onChange: setTitleEn,
                      sourceValue: title,
                    },
                    {
                      key: 'alias_en',
                      label: 'Đường dẫn bài viết (Tiếng Anh)',
                      value: aliasEn,
                      onChange: setAliasEn,
                      type: 'slug',
                      autoSlugFromKey: 'title_en',
                    },
                    {
                      key: 'summary_en',
                      label: 'Tóm tắt ngắn (Tiếng Anh)',
                      value: summaryEn,
                      onChange: setSummaryEn,
                      sourceValue: summary,
                      type: 'textarea',
                      rows: 3,
                    },
                    {
                      key: 'content_en',
                      label: 'Nội dung bài viết (Tiếng Anh)',
                      value: contentEn,
                      onChange: setContentEn,
                      sourceValue: content,
                      type: 'richtext',
                    },
                    {
                      key: 'seo_title_en',
                      label: 'Tiêu đề hiển thị trên Google (Tiếng Anh)',
                      value: seoTitleEn,
                      onChange: setSeoTitleEn,
                      sourceValue: seoTitle || title,
                      isSeo: true,
                    },
                    {
                      key: 'seo_keyword_en',
                      label: 'Từ khóa tìm kiếm (Tiếng Anh)',
                      value: seoKeywordEn,
                      onChange: setSeoKeywordEn,
                      sourceValue: seoKeyword,
                      isSeo: true,
                    },
                    {
                      key: 'seo_description_en',
                      label: 'Mô tả hiển thị trên Google (Tiếng Anh)',
                      value: seoDescriptionEn,
                      onChange: setSeoDescriptionEn,
                      sourceValue: seoDescription || summary,
                      type: 'textarea',
                      rows: 2,
                      isSeo: true,
                    },
                  ]
            }
          >
          {/* Section 1: Thông tin bài viết & Smart Trigger Bar */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 font-black dark:text-white">
                <FileText className="h-5 w-5 text-orange-600" />
                {isShareholderSelected ? 'Thông tin tài liệu cổ đông' : 'Thông tin bài viết'}
              </div>
              <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                Thông tin bắt buộc (*)
              </span>
            </div>

            {/* 1. Tiêu đề, Danh mục và Tóm tắt Sapo cốt lõi */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className={labelClass} htmlFor="field-title">Tiêu đề tin *</label>
                <input
                  id="field-title"
                  name="title"
                  className={inputClass}
                  value={title}
                  placeholder="Nhập tiêu đề bài viết tin tức hoặc sự kiện..."
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setTitle(nextTitle);
                    if (!manualAlias) setAlias(slugify(nextTitle));
                  }}
                />
              </div>
              <div id="field-category" className="md:col-span-2">
                <label className={labelClass}>Danh mục tin tức *</label>
                <SearchableSelect
                  options={categories.map((item) => ({ id: item.id, label: item.name }))}
                  selectedId={categoryId}
                  onChange={setCategoryId}
                />
              </div>
              {/* Tóm tắt bài viết / Sapo - Có thể nhập để thêm thông tin hoặc để trống */}
              <div className="md:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300" htmlFor="field-summary">
                      {isShareholderSelected ? 'Mô tả ngắn (không bắt buộc)' : 'Tóm tắt ngắn'}
                    </label>
                    {!isShareholderSelected && (
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 font-normal">
                        (Có thể nhập trước để AI tham khảo, hoặc để trống để AI tự tạo)
                      </span>
                    )}
                  </div>
                  {!isShareholderSelected && (
                    <AiMagicWand
                      label="Tóm tắt từ bài viết"
                      title="Tự động đọc nội dung bài viết và viết Sapo tóm tắt 1-2 câu"
                      onTrigger={handleAiSummary}
                      disabled={!title.trim() && !content.trim()}
                    />
                  )}
                </div>
                <textarea
                  id="field-summary"
                  name="summary"
                  rows={3}
                  className={inputClass}
                  value={summary}
                  placeholder={
                    isShareholderSelected
                      ? 'Mô tả ngắn về nội dung tài liệu / báo cáo cổ đông...'
                      : 'Đoạn văn tóm tắt ngắn gọn 1-2 câu dẫn nhập cho bài viết...'
                  }
                  onChange={(e) => setSummary(e.target.value)}
                />
              </div>

              {isShareholderSelected && (
                <div id="field-file" className="md:col-span-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                  <ProductFileInput
                    label="File tài liệu tải xuống (PDF / Báo cáo / Thông cáo) *"
                    value={fileUpload}
                    onChange={setFileUpload}
                    placeholder="Tải file PDF hoặc tài liệu cổ đông từ máy..."
                  />
                </div>
              )}
            </div>

            {/* Smart Trigger Bar: Kích hoạt ngay khi có Tiêu đề & Danh mục */}
            {!isShareholderSelected && (
              <div
                className={`mt-4 mb-4 rounded-xl border p-3.5 transition-all ${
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
                          ? 'Tự động điền gợi ý: Sẵn sàng tự động điền SEO, Tags, Gợi ý sản phẩm & Tin tức liên quan!'
                          : 'Tự động điền gợi ý (Nhập Tiêu đề và Chọn danh mục ở trên để mở khóa)'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isAnchorsReady
                        ? 'AI sẽ tự động tối ưu SEO Google, gắn thẻ Tags, đề xuất Sản phẩm và Tin liên quan từ cơ sở dữ liệu.'
                        : 'Hệ thống cần tối thiểu Tiêu đề và Danh mục để nhận diện ngữ cảnh và hỗ trợ điền tự động.'}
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
            )}

            {/* Các trường cấu hình đường dẫn & hiển thị */}
            {!isShareholderSelected && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80">
                <div>
                  <label className={labelClass}>Đường dẫn bài viết (Tự động tạo từ tiêu đề)</label>
                  <input
                    className={inputClass}
                    value={alias}
                    placeholder="duong-dan-tin-tuc"
                    onChange={(e) => {
                      setManualAlias(true);
                      setAlias(e.target.value);
                    }}
                  />
                </div>
              </div>
            )}
          </section>

          {/* Section 2: Nội dung chi tiết */}
          {!isShareholderSelected && (
          <section id="field-content" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between flex-wrap gap-2">
              <label className={labelClass}>Nội dung bài viết *</label>
              <AiMagicWand
                label="Khung dàn bài"
                title="Tạo khung cấu trúc dàn ý bài viết chuẩn mẫu B2B có sẵn các đề mục"
                onTrigger={handleAiOutline}
                disabled={!title.trim()}
              />
            </div>
            <RichTextEditor value={content} onChange={setContent} minHeight="360px" allowedEmbeds={['cta', 'form', 'video']} />

            {/* Khung xem trước Mục lục tự động (TOC Preview — đồng bộ với trang chi tiết bài viết) */}
            {(() => {
              const tocHeadings = extractTocItems(content);
              return (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2 dark:border-slate-700/80 dark:bg-slate-800/50">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      Mục lục tự động nhận diện ({tocHeadings.length} phần)
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Tự sinh từ thẻ Tiêu đề H2 / H3
                    </span>
                  </div>
                  {tocHeadings.length > 0 ? (
                    <ol className="space-y-1 pl-1">
                      {tocHeadings.map((h, i) => (
                        <li
                          key={`${i}-${h.id}`}
                          className="text-xs text-slate-700 dark:text-slate-300 flex items-center gap-2"
                        >
                          <span className="inline-block w-1 h-3.5 rounded-full bg-orange-600 shrink-0" />
                          <span className="font-semibold text-slate-900 dark:text-white">{i + 1}.</span>
                          <span className="truncate">{h.title}</span>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Chưa có tiêu đề phần (H2/H3). Chọn <strong>Tiêu đề H2</strong> hoặc{' '}
                      <strong>Tiêu đề H3</strong> trên thanh công cụ soạn thảo để tạo mục lục tự động ngoài trang tin.
                    </p>
                  )}
                </div>
              );
            })()}
          </section>
          )}

          {/* Section 3: Nội dung liên quan */}
          {!isShareholderSelected && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center gap-2 font-black dark:text-white">
              <Link2 className="h-5 w-5 text-orange-600" />
              Nội dung liên quan
            </div>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className={labelClass}>Tin liên quan</label>
                  <AiMagicWand
                    label="Gợi ý tin liên quan"
                    title="Tự động đề xuất các bài viết tin tức có cùng chủ đề hoặc giải pháp"
                    onTrigger={handleAiRelatedNews}
                    disabled={!title.trim() || relatedArticles.length === 0}
                  />
                </div>
                <SearchableMultiSelect
                  options={relatedArticles
                    .filter((item) => item.id !== articleToEdit?.id)
                    .map((item) => ({ id: item.id, label: item.title }))}
                  selectedIds={newsRelated}
                  onChange={setNewsRelated}
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Sản phẩm liên quan
                  </label>
                  <AiMagicWand
                    label="Gợi ý sản phẩm"
                    title="Tự động đề xuất phần mềm / thiết bị phù hợp với chủ đề bài viết"
                    onTrigger={handleAiRelatedProducts}
                    disabled={!title.trim() || relatedProducts.length === 0}
                  />
                </div>
                <SearchableMultiSelect
                  options={relatedProducts.map((item) => ({ id: item.id, label: item.name }))}
                  selectedIds={productsRelated}
                  onChange={setProductsRelated}
                />
              </div>
            </div>
          </section>
          )}
          </BilingualTranslationPanel>
        </main>

        {/* Sidebar Column */}
        <aside className="space-y-5">
          {/* Quality Panel */}
          <ContentQualityPanel
            title="Trạng thái xuất bản"
            onFieldFocus={handleFieldFocus}
            checks={
              isShareholderSelected
                ? [
                    { label: 'Tiêu đề tài liệu', passed: Boolean(title.trim()), required: true, fieldKey: 'title', group: 'content' },
                    { label: 'Đã chọn danh mục', passed: Boolean(categoryId), required: true, fieldKey: 'category', group: 'classification' },
                    { label: 'File tài liệu tải xuống', passed: Boolean(fileUpload.trim()), required: true, fieldKey: 'file', group: 'media' },
                  ]
                : [
                    { label: 'Tiêu đề tin tức', passed: Boolean(title.trim()), required: true, fieldKey: 'title', group: 'content' },
                    { label: 'Đã chọn danh mục', passed: Boolean(categoryId), required: true, fieldKey: 'category', group: 'classification' },
                    { label: 'Có tóm tắt (Sapo)', passed: Boolean(summary.trim()), required: true, fieldKey: 'summary', group: 'content' },
                    { label: 'Có nội dung bài viết', passed: content.replace(/<[^>]+>/g, '').trim().length > 30, required: true, fieldKey: 'content', group: 'content' },
                    { label: 'Hình ảnh đại diện', passed: Boolean(image), required: true, fieldKey: 'image', group: 'media' },
                    { label: 'Cấu hình SEO (Title & Description)', passed: Boolean(seoTitle.trim() && seoDescription.trim()), required: false, fieldKey: 'seo', group: 'seo' },
                  ]
            }
          />

          {/* Media và tệp */}
          {!isShareholderSelected && (
          <section id="field-image" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center gap-2 font-black dark:text-white">
              <ImageIcon className="h-5 w-5 text-orange-600" />
              Media và tệp
            </div>
            <div className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Hình ảnh đại diện
                  </label>
                  {image && (
                    <button
                      type="button"
                      onClick={() => setImage('')}
                      className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                    >
                      Xóa ảnh
                    </button>
                  )}
                </div>
                {image && (
                  <img
                    src={normalizeMediaUrl(selectedImage?.thumbnail_url ?? selectedImage?.url ?? image)}
                    alt={title || 'Ảnh đại diện'}
                    className="mb-2 aspect-video w-full rounded-xl object-cover border border-slate-200 dark:border-slate-700 bg-slate-100"
                  />
                )}
                <button
                  type="button"
                  onClick={() => setMediaPickerOpen(true)}
                  className="min-h-11 w-full rounded-xl border border-dashed border-orange-300 px-3 py-2.5 text-xs font-bold text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-950/20 cursor-pointer transition-colors"
                >
                  {image ? 'Đổi ảnh đại diện' : 'Chọn hoặc tải ảnh'}
                </button>
              </div>

              <ProductFileInput
                label="File đính kèm (Tài liệu/Thông cáo)"
                value={fileUpload}
                onChange={setFileUpload}
                placeholder="Tải file đính kèm từ máy..."
              />

              {/* Tags với Đũa thần AI */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Thẻ Tags
                  </label>
                  <AiMagicWand
                    label="Gợi ý Tags"
                    title="Tự động bóc tách từ khóa công nghệ và kỹ thuật"
                    onTrigger={handleAiTags}
                    disabled={!title.trim()}
                  />
                </div>
                <textarea
                  rows={3}
                  className={inputClass}
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="Ví dụ: BIM, Chuyển đổi số, Autodesk, Kết cấu (ngăn cách bằng dấu phẩy)"
                />
              </div>
            </div>
          </section>
          )}

          {/* Xuất bản & Ghim nổi bật */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center gap-2 font-black dark:text-white">
              <Star className="h-5 w-5 text-orange-600" />
              {isShareholderSelected ? 'Thời gian phát hành' : 'Xuất bản & Ghim nổi bật'}
            </div>
            <div className="space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {isShareholderSelected ? 'Ngày phát hành tài liệu' : 'Thời gian xuất bản (Giờ VN)'}
                  </label>
                  {isLocalDateTimeInFuture(createdTime) && (
                    <button
                      type="button"
                      onClick={() => setCreatedTime(toVietnamDateTimeLocalValue())}
                      className="text-[11px] font-semibold text-orange-600 hover:underline cursor-pointer"
                    >
                      Đặt về hiện tại
                    </button>
                  )}
                </div>
                <input
                  type="datetime-local"
                  className={inputClass}
                  value={createdTime}
                  onChange={(e) => setCreatedTime(e.target.value)}
                />
                {isLocalDateTimeInFuture(createdTime) ? (
                  <p className="mt-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-medium text-blue-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300">
                    Chế độ hẹn giờ: Bài viết sẽ tự động hiển thị ngoài website lúc{' '}
                    <strong>{formatVietnamScheduleLabel(createdTime)}</strong>.
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    Chọn mốc thời gian trong tương lai nếu muốn hẹn giờ tự động đăng bài.
                  </p>
                )}
              </div>

              {!isShareholderSelected && (
                <CmsFormFeaturedPinCard
                  itemNoun="bài viết"
                  isFeatured={isHot}
                  onToggleFeatured={(next) => {
                    setIsHot(next);
                    setShowInHomepage(next);
                    setOrdering(next ? 1 : 50);
                  }}
                  otherFeaturedCount={placementCounts.featured}
                  maxSlots={6}
                  roleDescription={
                    <>
                      Thứ tự tự động: <strong>#1</strong> làm Tin Tâm điểm lớn đầu trang,{' '}
                      <strong>#2–#4</strong> vào cột Đáng chú ý trang Tin tức,{' '}
                      <strong>Top 6</strong> hiển thị trên Trang chủ (2 slide × 3 bài) &amp; thanh chữ Hot News.
                    </>
                  }
                  onOpenFeaturedModal={onOpenFeaturedModal}
                />
              )}
            </div>
          </section>

          {/* SEO với Đũa thần AI */}
          {!isShareholderSelected && (
            <CmsSeoFieldsCard
              id="field-seo"
              heading="SEO Google"
              seoTitle={seoTitle}
              seoKeyword={seoKeyword}
              seoDescription={seoDescription}
              onChangeSeoTitle={setSeoTitle}
              onChangeSeoKeyword={setSeoKeyword}
              onChangeSeoDescription={setSeoDescription}
              onAiOptimize={handleAiSeo}
              aiDisabled={!title.trim()}
            />
          )}
        </aside>
      </div>

      {/* Media Picker Modal */}
      {mediaPickerOpen && (
        <PageMediaPickerModal
          currentId={image}
          images={mediaImages}
          locale={locale}
          returnValue="url"
          onClose={() => setMediaPickerOpen(false)}
          onConfirm={setImage}
        />
      )}

      {/* AI Outline Confirm Modal */}
      <CmsConfirmModal
        isOpen={showOutlineConfirm}
        title="Chèn thêm dàn bài AI?"
        description="Bài viết hiện đã có nội dung. Bạn có muốn chèn thêm khung dàn bài do AI khởi tạo vào cuối bài viết hiện tại không?"
        confirmLabel="Chèn vào cuối bài"
        variant="warning"
        zIndex="z-[80]"
        onClose={() => setShowOutlineConfirm(false)}
        onConfirm={() => executeAiOutline(true)}
      />

      {/* Preview Modal — full fidelity with public NewsDetailView */}
      <ArticlePreviewModal
        isOpen={previewOpen}
        categoryName={getCategoryName()}
        relatedArticles={relatedArticles}
        relatedProducts={relatedProducts}
        article={{
          id: articleToEdit?.id ?? 'preview',
          title,
          alias: alias || slugify(title),
          other_languages1: otherLanguages1,
          category_id: categoryId,
          summary,
          content,
          image,
          video,
          file_upload: fileUpload,
          tags: tagsText.split(',').map((item) => item.trim()).filter(Boolean),
          news_related: newsRelated,
          products_related: productsRelated,
          start_time: createdTime,
          end_time: endTime,
          published: articleToEdit?.published ?? false,
          is_hot: isHot,
          is_new: articleToEdit?.is_new ?? true,
          show_in_homepage: showInHomepage,
          ordering: Number(ordering) || 1,
          seo_title: seoTitle,
          seo_keyword: seoKeyword,
          seo_description: seoDescription,
          tawk_to: tawkTo,
          created_time: articleToEdit?.created_time ?? createdTime,
          updated_time: articleToEdit?.updated_time ?? createdTime,
          author: articleToEdit?.author ?? { name: 'Ban biên tập CIC' },
        }}
        onClose={() => setPreviewOpen(false)}
      />
    </div>
  );
};
