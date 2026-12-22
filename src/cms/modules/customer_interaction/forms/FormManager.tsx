import { sanitizeCmsErrorMessage } from '@/shared/ui/cms/errorUtils';
import React, { useState } from 'react';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { CmsDependencyModal } from '@/cms/components/dependencies/CmsDependencyModal';
import { useCmsDeleteWithDependencies } from '@/cms/components/dependencies/useCmsDeleteWithDependencies';
import {
  Plus,
  Search,
  FileCheck2,
  Calendar,
  X,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { FormItem, FormFilterState, FormFormData } from './types';
import { FormList } from './components/FormList';
import { FormBuilderView } from './FormBuilderView';
import { FormPreviewModal } from './components/FormPreviewModal';
import { FormSubmissionsModal } from './components/FormSubmissionsModal';
import { FormUsedByModal } from './components/FormUsedByModal';
import { FORM_STATUSES, FormStatus } from '../shared/constants/statusTypes';
import { CmsPageHeader } from '../../../components/ui/CmsPageHeader';
import { getCmsDictionary } from '@/cms/i18n/cmsDictionary';
import { CmsButton } from '../../../components/ui/CmsButton';
import { CmsBulkActionBar } from '../../../components/ui/CmsBulkActionBar';
import type { CmsLocale } from '../../../data/CmsDataSource';
import type { FormModuleData } from '../../../data/CustomerInteractionDataSource';
import { CmsTrashConfirmDialog } from '@/shared/ui/cms/CmsTrashConfirmDialog';

interface FormManagerProps {
  workspaceLocale: CmsLocale;
  data?: FormModuleData;
  onRefresh?: () => void;
  capabilities?: {
    create?: boolean;
    edit?: boolean;
    delete?: boolean;
  };
}

export const FormManager: React.FC<FormManagerProps> = ({
  workspaceLocale,
  data,
  onRefresh,
  capabilities = { create: true, edit: true, delete: true },
}) => {
  const dict = getCmsDictionary(workspaceLocale);
  const [forms, setForms] = useState<FormItem[]>(data?.forms ?? []);
  const [selectedFormIds, setSelectedFormIds] = useState<string[]>([]);

  React.useEffect(() => {
    if (data?.forms) {
      setForms(data.forms);
    }
  }, [data?.forms]);
  const [pageMode, setPageMode] = useState<'list' | 'builder'>('list');
  const [filter, setFilter] = useState<FormFilterState>({
    searchQuery: '',
    tab: 'all',
  });
  const [editingForm, setEditingForm] = useState<FormItem | null>(null);
  const [previewForm, setPreviewForm] = useState<FormItem | null>(null);
  const [submissionsForm, setSubmissionsForm] = useState<FormItem | null>(null);
  const [usedByForm, setUsedByForm] = useState<FormItem | null>(null);

  const [trashTargets, setTrashTargets] = useState<FormItem[] | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { showToast } = useCmsToast();

  // Filter & sort forms based on current filters
  const filteredForms = forms
    .filter((form) => {
      if (form.deletedAt) return false;

      // Status filter
      if (filter.status && form.status !== filter.status) return false;

      // Search filter
      if (filter.searchQuery.trim()) {
        const query = filter.searchQuery.toLowerCase();
        const matchAdminName = form.adminName.toLowerCase().includes(query);
        const matchTitle = form.title.toLowerCase().includes(query);
        const matchCode = form.code.toLowerCase().includes(query);
        if (!matchAdminName && !matchTitle && !matchCode) return false;
      }

      // Date range filter
      if (filter.dateFrom) {
        const fromDate = new Date(filter.dateFrom);
        fromDate.setHours(0, 0, 0, 0);
        const created = new Date(form.createdAt);
        if (created < fromDate) return false;
      }

      if (filter.dateTo) {
        const toDate = new Date(filter.dateTo);
        toDate.setHours(23, 59, 59, 999);
        const created = new Date(form.createdAt);
        if (created > toDate) return false;
      }

      return true;
    })
    .sort((a, b) => {
      if (filter.sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (filter.sortBy === 'submissions') {
        const subA = a.stats?.submissions || a.analytics?.clicks || 0;
        const subB = b.stats?.submissions || b.analytics?.clicks || 0;
        return subB - subA;
      }
      if (filter.sortBy === 'conversionRate') {
        const crA = a.stats?.conversionRate || a.analytics?.ctr || 0;
        const crB = b.stats?.conversionRate || b.analytics?.ctr || 0;
        return crB - crA;
      }
      if (filter.sortBy === 'name') {
        return a.title.localeCompare(b.title, 'vi');
      }
      // Default: newest first
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const hasActiveFilters =
    !!filter.searchQuery ||
    !!filter.status ||
    !!filter.dateFrom ||
    !!filter.dateTo ||
    !!filter.sortBy;

  const handleResetFilters = () => {
    setFilter({
      searchQuery: '',
      status: undefined,
      dateFrom: undefined,
      dateTo: undefined,
      sortBy: undefined,
      tab: 'all',
    });
  };

  // Handlers
  const handleToggleSelectAll = (pageIds?: string[]) => {
    const selectableAllIds = filteredForms
      .filter((f) => f.governance?.origin !== 'system')
      .map((f) => f.id);
    if (pageIds && pageIds.length > 0) {
      const selectableSet = new Set(selectableAllIds);
      const validPageIds = pageIds.filter((id) => selectableSet.has(id));
      const allSelected =
        validPageIds.length > 0 && validPageIds.every((id) => selectedFormIds.includes(id));
      if (allSelected) {
        setSelectedFormIds((prev) => prev.filter((id) => !validPageIds.includes(id)));
      } else {
        setSelectedFormIds((prev) => Array.from(new Set([...prev, ...validPageIds])));
      }
      return;
    }
    if (selectedFormIds.length === selectableAllIds.length && selectableAllIds.length > 0) {
      setSelectedFormIds([]);
    } else {
      setSelectedFormIds(selectableAllIds);
    }
  };

  const handleToggleSelectForm = (id: string) => {
    const target = forms.find((f) => f.id === id);
    if (target?.governance?.origin === 'system') return;
    if (selectedFormIds.includes(id)) {
      setSelectedFormIds(selectedFormIds.filter((item) => item !== id));
    } else {
      setSelectedFormIds([...selectedFormIds, id]);
    }
  };

  const handleEditForm = (form: FormItem) => {
    setEditingForm(form);
    setPageMode('builder');
  };

  const handleCreateNew = () => {
    setEditingForm(null);
    setPageMode('builder');
  };

  const handleOpenPreview = (form: FormItem) => {
    setPreviewForm(form);
  };

  const handleDuplicateForm = async (form: FormItem) => {
    const timestamp = Date.now().toString().slice(-4);
    const duplicatedCode = `${form.code}_copy_${timestamp}`;
    const newAdminName = `${form.adminName} (Bản sao)`;

    try {
      const res = await fetch('/api/cms/forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspace: workspaceLocale,
          code: duplicatedCode,
          adminName: newAdminName,
          title: form.title,
          description: form.description,
          status: 'draft',
          submitConfig: form.submitConfig,
          fields: form.fields.map((f, i) => ({
            ...f,
            position: i + 1,
            isLocked: false,
          })),
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(`Không thể nhân bản: ${err.error || 'Lỗi hệ thống'}`, 'error');
        return;
      }

      const json = await res.json();
      const createdForm = json.form;
      setForms((prev) => [
        {
          ...createdForm,
          governance: { origin: 'custom', allowedPlacements: ['rich_text', 'cta_action'] },
          analytics: { impressions: 0, clicks: 0, ctr: 0 },
        },
        ...prev,
      ]);
      showToast(`Đã nhân bản biểu mẫu "${newAdminName}" thành công!`);
      onRefresh?.();
    } catch (e: any) {
      showToast(sanitizeCmsErrorMessage(e, 'Không thể kết nối máy chủ. Vui lòng thử lại.'), 'error');
    }
  };

  const handleDeleteForm = (id: string) => {
    const target = forms.find((f) => f.id === id);
    if (target) {
      if (target.governance.origin === 'system') {
        showToast('Không thể xóa biểu mẫu hệ thống (System Form).', 'warning');
        return;
      }
      void formDependency.checkAndRequestDelete({
        id: target.id,
        label: target.adminName || target.title || `Biểu mẫu #${target.id}`,
      });
    }
  };

  const formDependency = useCmsDeleteWithDependencies({
    entityType: 'form',
    locale: workspaceLocale,
    onProceedDelete: async (target) => {
      const found = forms.find((f) => f.id === target.id);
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
    const targets = forms.filter((f) => selectedFormIds.includes(f.id));
    const nonSystemTargets = targets.filter((f) => f.governance.origin !== 'system');
    if (nonSystemTargets.length < targets.length) {
      showToast('Một số biểu mẫu hệ thống đã được bỏ qua khỏi danh sách xóa.', 'warning');
    }
    if (nonSystemTargets.length > 0) {
      setTrashTargets(nonSystemTargets);
    }
  };

  const handleConfirmDelete = async () => {
    if (!trashTargets || trashTargets.length === 0) return;
    setIsDeleting(true);
    try {
      const ids = trashTargets.map((f) => f.id);
      const res = await fetch('/api/cms/forms/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(`Không thể xóa biểu mẫu: ${err.error || 'Lỗi hệ thống'}`, 'error');
        return;
      }

      const now = new Date().toISOString();
      setForms((prev) =>
        prev.map((f) => (ids.includes(f.id) ? { ...f, deletedAt: now } : f))
      );
      setSelectedFormIds((prev) => prev.filter((id) => !ids.includes(id)));
      showToast(
        trashTargets.length === 1
          ? `Đã chuyển biểu mẫu "${trashTargets[0].adminName}" vào Thùng rác!`
          : `Đã chuyển ${trashTargets.length} biểu mẫu vào Thùng rác!`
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
    const target = forms.find((f) => f.id === id);
    if (target?.governance?.origin === 'system') {
      showToast('Biểu mẫu cố định trên website luôn ở trạng thái hoạt động.', 'warning');
      return;
    }
    const nextStatus = currentStatus === 'active' ? 'inactive' : 'active';
    try {
      const res = await fetch(`/api/cms/forms/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(`Không thể cập nhật trạng thái: ${err.error || 'Lỗi hệ thống'}`, 'error');
        return;
      }

      setForms((prev) =>
        prev.map((f) =>
          f.id === id
            ? {
                ...f,
                status: nextStatus as any,
                updatedAt: new Date().toISOString(),
              }
            : f
        )
      );
      showToast(`Đã chuyển trạng thái sang "${nextStatus === 'active' ? 'Đang kích hoạt' : 'Ngưng hoạt động'}"`);
      onRefresh?.();
    } catch (e: any) {
      showToast(sanitizeCmsErrorMessage(e, 'Không thể kết nối máy chủ. Vui lòng thử lại.'), 'error');
    }
  };

  const handleOpenSubmissions = (form: FormItem) => {
    setSubmissionsForm(form);
  };

  const handleStatusFilterChange = (statusVal: string) => {
    const newStatus = statusVal ? (statusVal as FormStatus) : undefined;
    setFilter((prev) => ({ ...prev, status: newStatus }));
  };

  const handleSaveForm = async (formData: FormFormData, action: 'draft' | 'publish') => {
    const targetStatus = action === 'publish' ? 'active' : 'draft';

    if (editingForm) {
      try {
        const res = await fetch(`/api/cms/forms/${editingForm.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            adminName: formData.adminName,
            title: formData.title,
            description: formData.description,
            status: targetStatus,
            incrementVersion: action === 'publish',
            submitConfig: formData.submitConfig,
            destinations: formData.destinations,
            fields: formData.fields,
          }),
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || 'Lỗi hệ thống');
        }

        const json = await res.json();
        const updatedForm = json.form;

        const nextForm: FormItem = updatedForm
          ? {
              ...editingForm,
              ...updatedForm,
              governance: editingForm.governance,
              analytics: editingForm.analytics,
            }
          : {
              ...editingForm,
              adminName: formData.adminName,
              title: formData.title,
              description: formData.description,
              status: targetStatus,
              submitConfig: formData.submitConfig,
              fields: formData.fields,
              destinations: formData.destinations as any,
              updatedAt: new Date().toISOString(),
            };

        setForms((prev) =>
          prev.map((f) => (f.id === editingForm.id ? nextForm : f))
        );
        setEditingForm(nextForm);
        showToast(
          action === 'publish'
            ? `Đã xuất bản "${formData.adminName}" (v${nextForm.currentVersion}) thành công!`
            : `Đã lưu bản nháp "${formData.adminName}" thành công!`,
          'success'
        );
        onRefresh?.();
      } catch (e: any) {
        const msg = sanitizeCmsErrorMessage(e, 'Không thể lưu biểu mẫu. Vui lòng kiểm tra lại thông tin.');
        showToast(msg, 'error');
        throw new Error(msg);
      }
    } else {
      // Create new form: wait for fast server response with button loading feedback
      try {
        const res = await fetch('/api/cms/forms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workspace: workspaceLocale,
            code: formData.code,
            adminName: formData.adminName,
            title: formData.title,
            description: formData.description,
            status: targetStatus,
            submitConfig: formData.submitConfig,
            destinations: formData.destinations,
            fields: formData.fields,
          }),
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || 'Lỗi tạo biểu mẫu');
        }

        const json = await res.json();
        const createdForm = {
          ...json.form,
          governance: { origin: 'custom' as const, allowedPlacements: ['rich_text', 'cta_action'] },
          analytics: { impressions: 0, clicks: 0, ctr: 0 },
        };

        setForms((prev) => [createdForm, ...prev]);
        setEditingForm(createdForm);
        showToast(
          action === 'publish'
            ? `Đã xuất bản biểu mẫu "${formData.adminName}" thành công!`
            : `Đã lưu bản nháp "${formData.adminName}" thành công!`,
          'success'
        );
        onRefresh?.();
      } catch (e: any) {
        showToast(sanitizeCmsErrorMessage(e, 'Không thể tạo biểu mẫu. Vui lòng thử lại.'), 'error');
        throw e;
      }
    }
  };

  if (pageMode === 'builder') {
    return (
      <FormBuilderView
        form={editingForm}
        workspaceLocale={workspaceLocale}
        emailTemplates={data?.emailTemplates ?? []}
        onSave={handleSaveForm}
        onCancel={() => {
          setPageMode('list');
          setEditingForm(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <CmsPageHeader
        icon={<FileCheck2 />}
        title={dict.modules.customerEngagement.forms.title}
        description={dict.modules.customerEngagement.forms.description}
        meta={<span className="rounded-md bg-orange-50 px-2 py-1 text-xs font-semibold text-orange-700 dark:bg-orange-950/40 dark:text-orange-300">{forms.filter((f) => !f.deletedAt).length} {dict.modules.customerEngagement.forms.itemUnit}</span>}
        actions={
          capabilities.create ? (
            <CmsButton variant="primary" size="sm" onClick={handleCreateNew} leadingIcon={<Plus />}>
              {dict.modules.customerEngagement.forms.createButton}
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
              placeholder={dict.modules.customerEngagement.forms.searchPlaceholder}
              value={filter.searchQuery}
              onChange={(e) => setFilter({ ...filter, searchQuery: e.target.value })}
              className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-orange-500 transition-colors"
            />
            {filter.searchQuery && (
              <button
                type="button"
                onClick={() => setFilter({ ...filter, searchQuery: '' })}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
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
              <option value="">{dict.modules.customerEngagement.forms.statusAll}</option>
              {FORM_STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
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
              <option value="submissions">Lượt gửi nhiều nhất</option>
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
        selectedCount={selectedFormIds.length}
        itemLabel={dict.modules.customerEngagement.forms.itemUnit}
        onClear={() => setSelectedFormIds([])}
        actions={[
          ...(capabilities.delete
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

      {/* Form List */}
      <FormList
          workspaceLocale={workspaceLocale}
        forms={filteredForms}
        selectedFormIds={selectedFormIds}
        onToggleSelectAll={handleToggleSelectAll}
        onToggleSelectForm={handleToggleSelectForm}
        onEditForm={handleEditForm}
        onOpenPreview={handleOpenPreview}
        onOpenSubmissions={handleOpenSubmissions}
        onDuplicateForm={handleDuplicateForm}
        onDeleteForm={handleDeleteForm}
        onQuickStatusToggle={handleQuickStatusToggle}
        onOpenUsedBy={(form) => setUsedByForm(form)}
      />

      {/* Modals */}
      <FormPreviewModal
        isOpen={!!previewForm}
        form={previewForm}
        onClose={() => setPreviewForm(null)}
      />

      <FormSubmissionsModal
        isOpen={!!submissionsForm}
        form={submissionsForm}
        onClose={() => setSubmissionsForm(null)}
      />

      <FormUsedByModal
        isOpen={!!usedByForm}
        form={usedByForm}
        onClose={() => setUsedByForm(null)}
      />

      <CmsTrashConfirmDialog
        open={Boolean(trashTargets && trashTargets.length > 0)}
        entityLabel="biểu mẫu"
        items={(trashTargets ?? []).map((item) => ({
          id: item.id,
          label: item.adminName || item.title || `Biểu mẫu #${item.id}`,
          sublabel: item.code || undefined,
        }))}
        busy={isDeleting}
        onClose={() => setTrashTargets(null)}
        onConfirm={handleConfirmDelete}
      />

      <CmsDependencyModal {...formDependency.modalProps} />
    </div>
  );
};
