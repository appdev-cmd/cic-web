import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import React, { useState } from 'react';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { CmsDependencyModal } from '@/cms/components/dependencies/CmsDependencyModal';
import { useCmsDeleteWithDependencies } from '@/cms/components/dependencies/useCmsDeleteWithDependencies';
import {
  Plus,
  Search,
  MousePointer2,
  Calendar,
  X,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { CtaItem, CtaFilterState, CtaFormData } from './types';
import { CtaList } from './components/CtaList';
import { CtaFormView } from './CtaFormView';
import { CtaPreviewModal } from './components/CtaPreviewModal';
import { CtaUsedByModal } from './components/CtaUsedByModal';
import { CTA_STATUSES, CTA_STATUS_LABELS, CtaStatus } from '../shared/constants/statusTypes';
import { ACTION_TYPES } from '../shared/constants/actionTypes';
import { CmsPageHeader } from '../../../components/ui/CmsPageHeader';
import { getCmsDictionary } from '@/cms/i18n/cmsDictionary';
import { CmsButton } from '../../../components/ui/CmsButton';
import { CmsBulkActionBar } from '../../../components/ui/CmsBulkActionBar';
import type { CmsLocale } from '../../../data/CmsDataSource';
import type { CtaModuleData } from '../../../data/CustomerInteractionDataSource';
import { CmsTrashConfirmDialog } from '@/shared/ui/cms/CmsTrashConfirmDialog';

interface CtaManagerProps {
  workspaceLocale: CmsLocale;
  data?: CtaModuleData;
  onRefresh?: () => void;
  capabilities?: {
    create?: boolean;
    edit?: boolean;
    delete?: boolean;
  };
}

export const CtaManager: React.FC<CtaManagerProps> = ({
  workspaceLocale,
  data,
  onRefresh,
  capabilities,
}) => {
  const canCreate = capabilities?.create ?? true;
  const canEdit = capabilities?.edit ?? true;
  const canDelete = capabilities?.delete ?? true;

  const dict = getCmsDictionary(workspaceLocale);
  const [ctas, setCtas] = useState<CtaItem[]>(data?.ctas ?? []);
  React.useEffect(() => {
    if (data?.ctas) setCtas(data.ctas);
  }, [data?.ctas]);
  const [selectedCtaIds, setSelectedCtaIds] = useState<string[]>([]);
  const [filter, setFilter] = useState<CtaFilterState>({
    searchQuery: '',
    tab: 'all',
  });
  const [viewMode, setViewMode] = useState<'list' | 'form'>('list');
  const [editingCta, setEditingCta] = useState<CtaItem | null>(null);
  const [previewCta, setPreviewCta] = useState<CtaItem | null>(null);
  const [usedByCta, setUsedByCta] = useState<CtaItem | null>(null);

  const [trashTargets, setTrashTargets] = useState<CtaItem[] | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { showToast } = useCmsToast();

  // Filter & sort ctas based on current filters
  const filteredCtas = ctas
    .filter((cta) => {
      if (cta.deletedAt) return false;

      // Status filter
      if (filter.status && cta.status !== filter.status) return false;

      // Search filter
      if (filter.searchQuery.trim()) {
        const query = filter.searchQuery.toLowerCase();
        const matchAdminName = cta.adminName.toLowerCase().includes(query);
        const matchDisplayText = cta.displayText.toLowerCase().includes(query);
        const matchCode = cta.code.toLowerCase().includes(query);
        if (!matchAdminName && !matchDisplayText && !matchCode) return false;
      }

      // Action type filter
      if (filter.actionType && cta.actionConfig.type !== filter.actionType) return false;

      // Date range filter
      if (filter.dateFrom) {
        const fromDate = new Date(filter.dateFrom);
        fromDate.setHours(0, 0, 0, 0);
        const created = new Date(cta.createdAt);
        if (created < fromDate) return false;
      }

      if (filter.dateTo) {
        const toDate = new Date(filter.dateTo);
        toDate.setHours(23, 59, 59, 999);
        const created = new Date(cta.createdAt);
        if (created > toDate) return false;
      }

      return true;
    })
    .sort((a, b) => {
      if (filter.sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (filter.sortBy === 'clicks') {
        return (b.analytics?.clicks || 0) - (a.analytics?.clicks || 0);
      }
      if (filter.sortBy === 'ctr') {
        return (b.analytics?.ctr || 0) - (a.analytics?.ctr || 0);
      }
      if (filter.sortBy === 'name') {
        return a.adminName.localeCompare(b.adminName, 'vi');
      }
      // Default: newest first
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const hasActiveFilters =
    !!filter.searchQuery ||
    !!filter.status ||
    !!filter.actionType ||
    !!filter.dateFrom ||
    !!filter.dateTo ||
    !!filter.sortBy;

  const handleResetFilters = () => {
    setFilter({
      searchQuery: '',
      status: undefined,
      actionType: undefined,
      dateFrom: undefined,
      dateTo: undefined,
      sortBy: undefined,
      tab: 'all',
    });
  };

  // Handlers
  const handleToggleSelectAll = (pageIds?: string[]) => {
    const selectableAllIds = filteredCtas
      .filter((c) => c.governance?.origin !== 'system')
      .map((c) => c.id);
    if (pageIds && pageIds.length > 0) {
      const selectableSet = new Set(selectableAllIds);
      const validPageIds = pageIds.filter((id) => selectableSet.has(id));
      const allSelected =
        validPageIds.length > 0 && validPageIds.every((id) => selectedCtaIds.includes(id));
      if (allSelected) {
        setSelectedCtaIds((prev) => prev.filter((id) => !validPageIds.includes(id)));
      } else {
        setSelectedCtaIds((prev) => Array.from(new Set([...prev, ...validPageIds])));
      }
      return;
    }
    if (selectedCtaIds.length === selectableAllIds.length && selectableAllIds.length > 0) {
      setSelectedCtaIds([]);
    } else {
      setSelectedCtaIds(selectableAllIds);
    }
  };

  const handleToggleSelectCta = (id: string) => {
    const target = ctas.find((c) => c.id === id);
    if (target?.governance?.origin === 'system') return;
    if (selectedCtaIds.includes(id)) {
      setSelectedCtaIds(selectedCtaIds.filter((item) => item !== id));
    } else {
      setSelectedCtaIds([...selectedCtaIds, id]);
    }
  };

  const handleEditCta = (cta: CtaItem) => {
    setEditingCta(cta);
    setViewMode('form');
  };

  const handleCreateNew = () => {
    setEditingCta(null);
    setViewMode('form');
  };

  const handleOpenPreview = (cta: CtaItem) => {
    setPreviewCta(cta);
  };

  const handleOpenUsedBy = (cta: CtaItem) => {
    setUsedByCta(cta);
  };

  const handleDuplicateCta = async (cta: CtaItem) => {
    const timestamp = Date.now().toString().slice(-4);
    const duplicatedCode = `${cta.code}_copy_${timestamp}`;
    const newAdminName = `${cta.adminName} (Bản sao)`;

    try {
      const res = await fetch('/api/cms/cta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspace: workspaceLocale,
          code: duplicatedCode,
          adminName: newAdminName,
          displayText: cta.displayText,
          description: cta.description,
          icon: cta.icon,
          styleVariant: cta.styleVariant || 'primary',
          actionType: cta.actionConfig.type,
          actionConfig: cta.actionConfig,
          formId: cta.actionConfig.formId,
          mediaAssetId: cta.actionConfig.fileId,
          emailTemplateId: cta.actionConfig.emailTemplateId,
          status: 'draft',
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(`Không thể nhân bản: ${err.error || 'Lỗi hệ thống'}`, 'error');
        return;
      }

      const json = await res.json();
      const createdCta = json.cta;
      setCtas((prev) => [
        {
          ...createdCta,
          governance: { origin: 'custom', allowedPlacements: ['rich_text'] },
          analytics: { impressions: 0, clicks: 0, ctr: 0 },
          usedByCount: 0,
          usedByPages: [],
        },
        ...prev,
      ]);
      showToast(`Đã nhân bản CTA "${newAdminName}" thành công!`);
      onRefresh?.();
    } catch (e: any) {
      showToast(sanitizeCmsErrorMessage(e, 'Không thể kết nối máy chủ. Vui lòng thử lại.'), 'error');
    }
  };

  const handleDeleteCta = (id: string) => {
    const target = ctas.find((c) => c.id === id);
    if (target) {
      if (target.governance?.origin === 'system') {
        showToast('Không thể xóa CTA hệ thống (System CTA).', 'warning');
        return;
      }
      void ctaDependency.checkAndRequestDelete({
        id: target.id,
        label: target.adminName || target.code || `CTA #${target.id}`,
      });
    }
  };

  const ctaDependency = useCmsDeleteWithDependencies({
    entityType: 'cta',
    locale: workspaceLocale,
    onProceedDelete: async (target) => {
      const found = ctas.find((c) => c.id === target.id);
      if (found) setTrashTargets([found]);
    },
    onDependenciesMutated: () => {
      onRefresh?.();
    },
  });

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const initialSearch = new URLSearchParams(window.location.search).get('search');
    if (initialSearch) {
      setFilter((prev) => ({ ...prev, searchQuery: initialSearch }));
    }
  }, []);

  const handleBulkDelete = () => {
    const targets = ctas.filter((c) => selectedCtaIds.includes(c.id));
    const nonSystemTargets = targets.filter((c) => c.governance?.origin !== 'system');
    if (nonSystemTargets.length < targets.length) {
      showToast('Một số CTA hệ thống đã được bỏ qua khỏi danh sách xóa.', 'warning');
    }
    if (nonSystemTargets.length > 0) {
      setTrashTargets(nonSystemTargets);
    }
  };

  const handleConfirmDelete = async () => {
    if (!trashTargets || trashTargets.length === 0) return;
    setIsDeleting(true);
    try {
      const ids = trashTargets.map((c) => c.id);
      const res = await fetch('/api/cms/cta/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(`Không thể xóa CTA: ${err.error || 'Lỗi hệ thống'}`, 'error');
        return;
      }

      const now = new Date().toISOString();
      setCtas((prev) =>
        prev.map((c) => (ids.includes(c.id) ? { ...c, deletedAt: now } : c))
      );
      setSelectedCtaIds((prev) => prev.filter((id) => !ids.includes(id)));
      showToast(
        trashTargets.length === 1
          ? `Đã chuyển CTA "${trashTargets[0].adminName}" vào Thùng rác!`
          : `Đã chuyển ${trashTargets.length} CTA vào Thùng rác!`
      );
      setTrashTargets(null);
      onRefresh?.();
    } catch (e: any) {
      showToast(sanitizeCmsErrorMessage(e, 'Không thể kết nối máy chủ. Vui lòng thử lại.'), 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleQuickStatusToggle = async (id: string, currentStatus: string) => {
    const target = ctas.find((c) => c.id === id);
    if (target?.governance?.origin === 'system') {
      showToast('CTA cố định trên website luôn ở trạng thái hoạt động.', 'warning');
      return;
    }
    const nextStatus = currentStatus === 'active' ? 'inactive' : 'active';
    try {
      const res = await fetch(`/api/cms/cta/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(`Không thể cập nhật trạng thái: ${err.error || 'Lỗi hệ thống'}`, 'error');
        return;
      }

      setCtas((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                status: nextStatus as any,
                updatedAt: new Date().toISOString(),
              }
            : c
        )
      );
      showToast(`Đã chuyển trạng thái sang "${nextStatus === 'active' ? 'Đang kích hoạt' : 'Ngưng hoạt động'}"`);
      onRefresh?.();
    } catch (e: any) {
      showToast(sanitizeCmsErrorMessage(e, 'Không thể kết nối máy chủ. Vui lòng thử lại.'), 'error');
    }
  };

  const handleStatusFilterChange = (statusVal: string) => {
    const newStatus = statusVal ? (statusVal as CtaStatus) : undefined;
    setFilter((prev) => ({ ...prev, status: newStatus }));
  };

  const handleSaveCta = async (ctaData: CtaFormData, action: 'draft' | 'publish'): Promise<boolean> => {
    const targetStatus = action === 'publish' ? 'active' : 'draft';

    try {
      if (editingCta) {
        const res = await fetch(`/api/cms/cta/${editingCta.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            adminName: ctaData.adminName,
            displayText: ctaData.displayText,
            description: ctaData.description,
            icon: ctaData.icon,
            styleVariant: ctaData.styleVariant,
            actionType: ctaData.actionConfig.type,
            actionConfig: ctaData.actionConfig,
            formId: ctaData.actionConfig.formId,
            mediaAssetId: ctaData.actionConfig.fileId,
            emailTemplateId: ctaData.actionConfig.emailTemplateId,
            status: targetStatus,
          }),
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          showToast(`Lỗi lưu CTA: ${err.error || 'Lỗi hệ thống'}`, 'error');
          return false;
        }

        const json = await res.json();
        const updatedCta = json.cta;

        const nextCta = {
          ...editingCta,
          ...updatedCta,
          governance: editingCta.governance,
          analytics: editingCta.analytics,
          usedByCount: editingCta.usedByCount,
          usedByPages: editingCta.usedByPages,
        };
        setCtas((prev) =>
          prev.map((c) => (c.id === editingCta.id ? nextCta : c))
        );
        setEditingCta(nextCta);
        showToast(
          action === 'publish'
            ? `Đã lưu và xuất bản CTA "${ctaData.adminName}" thành công!`
            : `Đã lưu bản nháp CTA "${ctaData.adminName}" thành công!`
        );
      } else {
        const res = await fetch('/api/cms/cta', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workspace: workspaceLocale,
            code: ctaData.code,
            adminName: ctaData.adminName,
            displayText: ctaData.displayText,
            description: ctaData.description,
            icon: ctaData.icon,
            styleVariant: ctaData.styleVariant,
            actionType: ctaData.actionConfig.type,
            actionConfig: ctaData.actionConfig,
            formId: ctaData.actionConfig.formId,
            mediaAssetId: ctaData.actionConfig.fileId,
            emailTemplateId: ctaData.actionConfig.emailTemplateId,
            status: targetStatus,
          }),
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          showToast(`Lỗi tạo CTA: ${err.error || 'Lỗi hệ thống'}`, 'error');
          return false;
        }

        const json = await res.json();
        const createdCta = {
          ...json.cta,
          governance: { origin: 'custom' as const, allowedPlacements: ['rich_text'] },
          analytics: { impressions: 0, clicks: 0, ctr: 0 },
          usedByCount: 0,
          usedByPages: [],
        };

        setCtas((prev) => [createdCta, ...prev]);
        setEditingCta(createdCta);
        showToast(
          action === 'publish'
            ? `Đã tạo và xuất bản CTA "${ctaData.adminName}" thành công!`
            : `Đã tạo bản nháp CTA "${ctaData.adminName}" thành công!`
        );
      }

      onRefresh?.();
      return true;
    } catch (e: any) {
      showToast(sanitizeCmsErrorMessage(e, 'Không thể kết nối máy chủ. Vui lòng thử lại.'), 'error');
      return false;
    }
  };

  return (
    <div className="space-y-6">
      {viewMode === 'form' ? (
        <CtaFormView
          cta={editingCta}
          workspaceLocale={workspaceLocale}
          forms={data?.forms ?? []}
          emailTemplates={data?.emailTemplates ?? []}
          downloadFiles={data?.downloadFiles ?? []}
          onSave={handleSaveCta}
          onCancel={() => {
            setViewMode('list');
            setEditingCta(null);
          }}
        />
      ) : (
        <>
          {/* Header */}
          <CmsPageHeader
            icon={<MousePointer2 />}
            title="Quản lý CTA"
            description="Quản lý nút kêu gọi hành động trên toàn website"
            meta={<span className="rounded-md bg-orange-50 px-2 py-1 text-xs font-semibold text-orange-700 dark:bg-orange-950/40 dark:text-orange-300">{ctas.filter((c) => !c.deletedAt).length} CTA</span>}
        actions={
          canCreate ? (
            <CmsButton variant="primary" size="sm" onClick={handleCreateNew} leadingIcon={<Plus />}>
              Tạo CTA mới
            </CmsButton>
          ) : undefined
        }
      />

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-2xs space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex items-center flex-1 max-w-md">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <Search className="w-4 h-4 text-slate-400" />
            </div>
            <input
              type="text"
              placeholder="Tìm kiếm theo tên, mã, nội dung..."
              value={filter.searchQuery}
              onChange={(e) => setFilter({ ...filter, searchQuery: e.target.value })}
              className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-orange-500 transition-colors"
            />
            {filter.searchQuery && (
              <button
                type="button"
                onClick={() => setFilter({ ...filter, searchQuery: '' })}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Dropdowns & Controls */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Status filter */}
            <select
              value={filter.status || ''}
              onChange={(e) => handleStatusFilterChange(e.target.value)}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
            >
              <option value="">{dict.modules.customerEngagement.cta.statusAll}</option>
              {CTA_STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>

            {/* Action Type Dropdown */}
            <select
              value={filter.actionType || ''}
              onChange={(e) => setFilter({ ...filter, actionType: (e.target.value as any) || undefined })}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
            >
              <option value="">Tất cả Hành động</option>
              {ACTION_TYPES.map((action) => (
                <option key={action.value} value={action.value}>
                  {action.label}
                </option>
              ))}
            </select>

            {/* Date Range Inputs */}
            <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300">
              <Calendar className="w-3.5 h-3.5 text-orange-500 shrink-0" />
              <span className="text-[11px] text-slate-400">Từ:</span>
              <input
                type="date"
                value={filter.dateFrom || ''}
                onChange={(e) => setFilter({ ...filter, dateFrom: e.target.value || undefined })}
                className="bg-transparent focus:outline-none text-xs text-slate-800 dark:text-slate-200 cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300">
              <Calendar className="w-3.5 h-3.5 text-orange-500 shrink-0" />
              <span className="text-[11px] text-slate-400">Đến:</span>
              <input
                type="date"
                value={filter.dateTo || ''}
                onChange={(e) => setFilter({ ...filter, dateTo: e.target.value || undefined })}
                className="bg-transparent focus:outline-none text-xs text-slate-800 dark:text-slate-200 cursor-pointer"
              />
            </div>

            {/* Sort Dropdown */}
            <select
              value={filter.sortBy || 'newest'}
              onChange={(e) => setFilter({ ...filter, sortBy: e.target.value as any })}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
            >
              <option value="newest">Mới nhất</option>
              <option value="oldest">Cũ nhất</option>
              <option value="name">Tên (A-Z)</option>
            </select>

            {/* Reset Filters Button */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="ml-auto flex h-9 w-24 shrink-0 items-center justify-center gap-1 rounded-xl bg-slate-100 px-0 text-xs font-semibold text-slate-600 transition-all hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                title="Xóa tất cả điều kiện lọc"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Xóa bộ lọc</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bulk Actions */}
      <CmsBulkActionBar
        selectedCount={selectedCtaIds.length}
        itemLabel={dict.modules.customerEngagement.cta.itemUnit}
        onClear={() => setSelectedCtaIds([])}
        actions={[
          ...(canDelete
            ? [
                {
                  label: 'Xóa',
                  variant: 'danger' as const,
                  onClick: handleBulkDelete,
                },
              ]
            : []),
        ]}
      />

      {/* CTA List */}
      <CtaList
          workspaceLocale={workspaceLocale}
        ctas={filteredCtas}
        selectedCtaIds={selectedCtaIds}
        onToggleSelectAll={handleToggleSelectAll}
        onToggleSelectCta={handleToggleSelectCta}
        onEditCta={handleEditCta}
        onOpenPreview={handleOpenPreview}
        onOpenUsedBy={handleOpenUsedBy}
        onDuplicateCta={handleDuplicateCta}
        onDeleteCta={handleDeleteCta}
        onQuickStatusToggle={handleQuickStatusToggle}
      />
        </>
      )}

      {/* Modals */}
      <CtaPreviewModal
        isOpen={!!previewCta}
        cta={previewCta}
        onClose={() => setPreviewCta(null)}
      />

      <CtaUsedByModal
        isOpen={!!usedByCta}
        cta={usedByCta}
        onClose={() => setUsedByCta(null)}
      />

      <CmsTrashConfirmDialog
        open={Boolean(trashTargets && trashTargets.length > 0)}
        entityLabel="CTA"
        items={(trashTargets ?? []).map((item) => ({
          id: item.id,
          label: item.adminName || `CTA #${item.id}`,
          sublabel: item.code || undefined,
        }))}
        busy={isDeleting}
        onClose={() => setTrashTargets(null)}
        onConfirm={handleConfirmDelete}
      />

      <CmsDependencyModal {...ctaDependency.modalProps} />
    </div>
  );
};
