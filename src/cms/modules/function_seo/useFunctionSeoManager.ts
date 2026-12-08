import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import { useEffect, useMemo, useState } from 'react';
import type { CmsLocale } from '../../data/CmsDataSource';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { getCmsDictionary } from '@/cms/i18n/cmsDictionary';
import { updateFunctionSeo, updateFunctionSeoTemplate } from '@/features/function-seo/server/actions';
import type { FunctionSeoRecord, SeoFacetLevel } from '@/features/function-seo/types';

export type SeoHealthFilter = 'all' | 'noindex' | 'missing-title' | 'missing-description' | 'missing-owner';

export interface UseFunctionSeoManagerProps {
  workspaceLocale?: CmsLocale;
  data?: FunctionSeoRecord[];
  initialData?: Record<'vi' | 'en', FunctionSeoRecord[]>;
}

function cloneRecords(items: FunctionSeoRecord[]): FunctionSeoRecord[] {
  return items.map((item) => ({
    ...item,
    facetLevels: item.facetLevels?.map((f) => ({ ...f })),
  }));
}

export function useFunctionSeoManager({
  workspaceLocale: propLocale,
  data,
  initialData,
}: UseFunctionSeoManagerProps) {
  const [activeLocale, setActiveLocale] = useState<'vi' | 'en'>(propLocale === 'en' ? 'en' : 'vi');
  const dict = getCmsDictionary('vi');

  const [recordsByLocale, setRecordsByLocale] = useState<Record<'vi' | 'en', FunctionSeoRecord[]>>(() => ({
    vi: cloneRecords(initialData?.vi ?? (propLocale !== 'en' ? data ?? [] : [])),
    en: cloneRecords(initialData?.en ?? (propLocale === 'en' ? data ?? [] : [])),
  }));

  useEffect(() => {
    if (initialData) {
      setRecordsByLocale({
        vi: cloneRecords(initialData.vi ?? []),
        en: cloneRecords(initialData.en ?? []),
      });
    } else if (data) {
      const targetLocale: 'vi' | 'en' = propLocale === 'en' ? 'en' : 'vi';
      setRecordsByLocale((prev) => ({
        ...prev,
        [targetLocale]: cloneRecords(data),
      }));
    }
  }, [initialData, data, propLocale]);

  const records = recordsByLocale[activeLocale] ?? [];

  const [query, setQuery] = useState('');
  const [editingMain, setEditingMain] = useState<FunctionSeoRecord | null>(null);
  const [editingFacet, setEditingFacet] = useState<{
    recordId: string;
    recordLabel: string;
    facet: SeoFacetLevel;
  } | null>(null);
  const [isSavingMain, setIsSavingMain] = useState(false);
  const [isSavingFacet, setIsSavingFacet] = useState(false);

  const { toast } = useCmsToast();
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [activeSection, setActiveSection] = useState<'overview' | 'templates' | 'redirects'>('overview');
  const [healthFilter, setHealthFilter] = useState<SeoHealthFilter>('all');

  const notify = (msg: string) => {
    toast.success(msg);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const healthFiltered = records.filter((item) => {
      if (healthFilter === 'noindex') return !item.indexable;
      if (healthFilter === 'missing-title') return !item.title.trim();
      if (healthFilter === 'missing-description') return !item.description.trim();
      if (healthFilter === 'missing-owner') {
        return item.detailStatus === 'missing' || item.facetLevels?.some((facet) => facet.status === 'missing');
      }
      return true;
    });
    if (!q) return healthFiltered;
    return healthFiltered.filter((item) => {
      const matchMain = `${item.label} ${item.path} ${item.module}`.toLowerCase().includes(q);
      const matchFacets = item.facetLevels?.some((f) =>
        `${f.title} ${f.pattern}`.toLowerCase().includes(q),
      );
      return matchMain || matchFacets;
    });
  }, [healthFilter, query, records]);

  const paginatedRecords = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => {
    const lastPage = Math.max(1, Math.ceil(filtered.length / pageSize));
    if (currentPage > lastPage) setCurrentPage(lastPage);
  }, [currentPage, filtered.length, pageSize]);

  const saveMainSeo = async () => {
    if (!editingMain || isSavingMain) return;
    setIsSavingMain(true);
    try {
      await updateFunctionSeo({
        id: editingMain.id,
        locale: activeLocale,
        title: editingMain.title,
        keywords: editingMain.keywords,
        description: editingMain.description,
        canonicalPath: editingMain.canonicalPath,
        indexable: editingMain.indexable,
      });

      const updatedAt = new Date().toISOString();
      const updatedDetailStatus =
        editingMain.title.trim() && editingMain.description.trim()
          ? ('available' as const)
          : ('missing' as const);

      setRecordsByLocale((prev) => ({
        vi: prev.vi.map((item) => {
          if (item.id !== editingMain.id) return item;
          if (activeLocale === 'vi') {
            return { ...editingMain, detailStatus: updatedDetailStatus, updatedAt };
          }
          return { ...item, indexable: editingMain.indexable };
        }),
        en: prev.en.map((item) => {
          if (item.id !== editingMain.id) return item;
          if (activeLocale === 'en') {
            return { ...editingMain, detailStatus: updatedDetailStatus, updatedAt };
          }
          return { ...item, indexable: editingMain.indexable };
        }),
      }));

      setEditingMain(null);
      notify('Đã lưu cấu hình SEO trang chính vào cơ sở dữ liệu.');
    } catch (err: unknown) {
      toast.error(sanitizeCmsErrorMessage(err, 'Không thể lưu cấu hình SEO.'));
    } finally {
      setIsSavingMain(false);
    }
  };

  const toggleIndexable = async (record: FunctionSeoRecord) => {
    const updated = !record.indexable;
    try {
      await updateFunctionSeo({
        id: record.id,
        locale: activeLocale,
        title: record.title,
        keywords: record.keywords,
        description: record.description,
        canonicalPath: record.canonicalPath,
        indexable: updated,
      });
      setRecordsByLocale((prev) => ({
        vi: prev.vi.map((item) => (item.id === record.id ? { ...item, indexable: updated } : item)),
        en: prev.en.map((item) => (item.id === record.id ? { ...item, indexable: updated } : item)),
      }));
      notify(`Đã ${updated ? 'bật' : 'tắt'} lập chỉ mục cho "${record.label}".`);
    } catch (err: unknown) {
      toast.error(sanitizeCmsErrorMessage(err, 'Không thể cập nhật chỉ số lập chỉ mục.'));
    }
  };

  const saveFacetSeo = async (updatedFacet: SeoFacetLevel) => {
    if (!editingFacet || isSavingFacet) return;
    setIsSavingFacet(true);
    try {
      await updateFunctionSeoTemplate({
        recordId: editingFacet.recordId,
        locale: activeLocale,
        templateKey: updatedFacet.id,
        titleTemplate: updatedFacet.titleTemplate ?? '',
        keywordsTemplate: updatedFacet.keywordsTemplate ?? '',
        descriptionTemplate: updatedFacet.descriptionTemplate ?? '',
      });

      const updatedAt = new Date().toISOString();
      setRecordsByLocale((prev) => ({
        ...prev,
        [activeLocale]: prev[activeLocale].map((item) => {
          if (item.id !== editingFacet.recordId) return item;
          const existing = item.facetLevels || [];
          const index = existing.findIndex((f) => f.id === updatedFacet.id);
          const updatedLevels =
            index >= 0
              ? existing.map((f, i) => (i === index ? updatedFacet : f))
              : [...existing, updatedFacet];
          return {
            ...item,
            updatedAt,
            facetLevels: updatedLevels,
          };
        }),
      }));

      setEditingFacet(null);
      notify(`Đã lưu mẫu SEO "${updatedFacet.title}" vào cơ sở dữ liệu.`);
    } catch (err: unknown) {
      toast.error(sanitizeCmsErrorMessage(err, 'Không thể lưu mẫu SEO.'));
    } finally {
      setIsSavingFacet(false);
    }
  };

  const handleEditWarningDirect = (recordId: string) => {
    const target =
      records.find((r) => r.id === recordId || r.path === recordId || r.routeKey === recordId) ||
      records.find((r) => recordId.includes(r.path) || r.path.includes(recordId));

    if (target) {
      setEditingMain({ ...target });
    } else {
      toast.error('Không tìm thấy bản ghi cấu hình SEO tương ứng.');
    }
  };

  const toggleExpanded = (id: string) =>
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const navigateTo = (href: string) => {
    window.location.href = href;
  };

  return {
    activeLocale,
    setActiveLocale,
    dict,
    records,
    query,
    setQuery,
    editingMain,
    setEditingMain,
    editingFacet,
    setEditingFacet,
    isSavingMain,
    isSavingFacet,
    expandedIds,
    toggleExpanded,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    activeSection,
    setActiveSection,
    healthFilter,
    setHealthFilter,
    filtered,
    paginatedRecords,
    saveMainSeo,
    toggleIndexable,
    saveFacetSeo,
    handleEditWarningDirect,
    navigateTo,
    notify,
  };
}
