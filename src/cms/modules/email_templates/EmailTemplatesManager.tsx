'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useCmsToast } from '@/cms/context/CmsToastContext';
import { CmsDependencyModal } from '@/cms/components/dependencies/CmsDependencyModal';
import { useCmsDeleteWithDependencies } from '@/cms/components/dependencies/useCmsDeleteWithDependencies';
import { Check, Copy, Edit, Eye, Globe, Link2, MailCheck, Plus, Search, Trash2 } from 'lucide-react';
import { CmsButton, CmsIconButton } from '../../components/ui/CmsButton';
import { CmsPageHeader } from '../../components/ui/CmsPageHeader';
import { CmsPagination } from '../../components/ui/CmsPagination';
import { CmsSelectionCheckbox } from '../../components/ui/CmsSelectionCheckbox';
import { CmsLocaleDataTabs } from '@/cms/components/BilingualTranslationPanel';
import { CmsTrashConfirmDialog } from '@/shared/ui/cms/CmsTrashConfirmDialog';
import { EmailTemplatesFormView, type EmailTemplateDraftSeed } from './EmailTemplatesFormView';
import { EmailTemplatePreviewModal } from './EmailTemplatePreviewModal';
import { EmailTemplateUsageModal } from './EmailTemplateUsageModal';
import {
  EmailAudience,
  EmailEvent,
  EmailTemplate,
  EmailTemplateStatus,
  EmailWorkspace,
  EMAIL_EVENTS,
  TEMPLATE_STATUSES,
} from './types';
import type { EmailUsageItem } from '@/features/email-templates/types';

interface Props {
  workspaceLocale: EmailWorkspace;
  onWorkspaceLocaleChange?: (next: EmailWorkspace) => void;
  initialDataByLocale?: Record<EmailWorkspace, EmailTemplate[]>;
  initialTemplates?: EmailTemplate[];
  onRefresh?: () => void;
  data?: { templates: EmailTemplate[] };
  capabilities?: {
    create: boolean;
    edit: boolean;
    delete: boolean;
  };
}

function sanitizeErrorMessage(error: unknown, fallback: string): string {
  if (!error) return fallback;
  const msg = typeof error === 'string' ? error : (error as { message?: string })?.message || '';
  if (!msg) return fallback;
  const lower = msg.toLowerCase();
  if (lower.includes('unique') || lower.includes('duplicate') || lower.includes('already exists') || lower.includes('tồn tại')) {
    return 'Mẫu email cho sự kiện và đối tượng này đã tồn tại trong ngôn ngữ này.';
  }
  if (lower.includes('missing') || lower.includes('bắt buộc') || lower.includes('required')) {
    return 'Vui lòng điền đầy đủ các thông tin bắt buộc.';
  }
  if (lower.includes('permission') || lower.includes('quyền') || lower.includes('forbidden') || lower.includes('unauthorized')) {
    return 'Bạn không có quyền thực hiện thao tác này.';
  }
  if (lower.includes('postgres') || lower.includes('syntax') || lower.includes('relation') || lower.includes('internal server error')) {
    return 'Hệ thống gặp sự cố khi lưu dữ liệu. Vui lòng thử lại sau.';
  }
  if (msg.length < 90 && !msg.includes(';') && !msg.includes('{') && !msg.includes('at ')) {
    return msg;
  }
  return fallback;
}

export const EmailTemplatesManager: React.FC<Props> = ({
  workspaceLocale,
  onWorkspaceLocaleChange,
  initialDataByLocale,
  initialTemplates,
  onRefresh,
  data,
  capabilities,
}) => {
  const canCreate = capabilities ? capabilities.create : true;
  const canEdit = capabilities ? capabilities.edit : true;
  const canDelete = capabilities ? capabilities.delete : true;

  const [templatesByLocale, setTemplatesByLocale] = useState<Record<EmailWorkspace, EmailTemplate[]>>(() => {
    if (initialDataByLocale) {
      return { vi: initialDataByLocale.vi || [], en: initialDataByLocale.en || [] };
    }
    const fallbackList = initialTemplates || data?.templates || [];
    return {
      vi: workspaceLocale === 'vi' ? fallbackList : [],
      en: workspaceLocale === 'en' ? fallbackList : [],
    };
  });

  useEffect(() => {
    if (initialDataByLocale) {
      setTemplatesByLocale({
        vi: initialDataByLocale.vi || [],
        en: initialDataByLocale.en || [],
      });
    } else if (initialTemplates) {
      setTemplatesByLocale((prev) => ({
        ...prev,
        [workspaceLocale]: initialTemplates,
      }));
    }
  }, [initialDataByLocale, initialTemplates, workspaceLocale]);

  const templates = templatesByLocale[workspaceLocale] || [];
  const otherLocale: EmailWorkspace = workspaceLocale === 'vi' ? 'en' : 'vi';
  const otherLocaleTemplates = templatesByLocale[otherLocale] || [];

  const pairedKeyMap = useMemo(() => {
    const map = new Map<string, EmailTemplate>();
    for (const item of otherLocaleTemplates) {
      const key = `${item.event}::${item.audience}`;
      if (!map.has(key) || item.status === 'active') {
        map.set(key, item);
      }
    }
    return map;
  }, [otherLocaleTemplates]);

  const [view, setView] = useState<'list' | 'form'>('list');
  const [editing, setEditing] = useState<EmailTemplate | null>(null);
  const [draftSeed, setDraftSeed] = useState<EmailTemplateDraftSeed | null>(null);
  const [previewing, setPreviewing] = useState<EmailTemplate | null>(null);
  const [usageTemplate, setUsageTemplate] = useState<EmailTemplate | null>(null);
  const [usages, setUsages] = useState<EmailUsageItem[]>([]);
  const [loadingUsage, setLoadingUsage] = useState(false);
  const [query, setQuery] = useState('');
  const [event, setEvent] = useState<'all' | EmailEvent | string>('all');
  const [audience, setAudience] = useState<'all' | EmailAudience>('all');
  const [status, setStatus] = useState<'all' | EmailTemplateStatus>('all');
  const [selected, setSelected] = useState<string[]>([]);
  const { showToast } = useCmsToast();
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [actionLoading, setActionLoading] = useState(false);
  const [deleteTargets, setDeleteTargets] = useState<EmailTemplate[]>([]);
  const emailTemplateDependency = useCmsDeleteWithDependencies({
    entityType: 'email_template',
    locale: workspaceLocale,
    onProceedDelete: async (target) => {
      const found = (templatesByLocale[workspaceLocale] || []).find((t) => t.id === target.id);
      if (found) setDeleteTargets([found]);
    },
    onDependenciesMutated: () => {
      onRefresh?.();
    },
  });
  const [isDeleting, setIsDeleting] = useState(false);

  const notify = (message: string, tone: 'success' | 'error' = 'success') => {
    showToast(message, tone);
  };

  const handleLocaleSwitch = (nextLocale: EmailWorkspace) => {
    setSelected([]);
    setCurrentPage(1);
    onWorkspaceLocaleChange?.(nextLocale);
  };

  const upsertLocalTemplate = (saved: EmailTemplate) => {
    setTemplatesByLocale((prev) => {
      const targetWs: EmailWorkspace = saved.workspace === 'en' ? 'en' : 'vi';
      const existingList = prev[targetWs] || [];
      const idx = existingList.findIndex((item) => item.id === saved.id);
      const nextList =
        idx >= 0
          ? existingList.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...existingList];
      return { ...prev, [targetWs]: nextList };
    });
  };

  const rows = useMemo(
    () =>
      templates.filter(
        (item) =>
          (!query.trim() || `${item.name} ${item.subject}`.toLowerCase().includes(query.toLowerCase().trim())) &&
          (event === 'all' || item.event === event) &&
          (audience === 'all' || item.audience === audience) &&
          (status === 'all' || item.status === status)
      ),
    [templates, query, event, audience, status]
  );

  const paginatedRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => {
    const lastPage = Math.max(1, Math.ceil(rows.length / pageSize));
    if (currentPage > lastPage) setCurrentPage(lastPage);
  }, [currentPage, pageSize, rows.length]);

  useEffect(() => {
    if (usageTemplate) {
      setLoadingUsage(true);
      fetch(`/api/cms/email-templates/${usageTemplate.id}/usage`)
        .then((res) => (res.ok ? res.json() : { usages: [] }))
        .then((json) => setUsages(json.usages || []))
        .catch(() => setUsages([]))
        .finally(() => setLoadingUsage(false));
    } else {
      setUsages([]);
    }
  }, [usageTemplate]);

  const save = async (formData: Partial<EmailTemplate> & { publishNow?: boolean }) => {
    try {
      setActionLoading(true);
      const isPublished = Boolean(formData.publishNow || formData.status === 'active');
      const targetWorkspace: EmailWorkspace = formData.workspace === 'en' ? 'en' : 'vi';

      if (editing) {
        const res = await fetch(`/api/cms/email-templates/${editing.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(sanitizeErrorMessage(err.error, 'Lỗi lưu mẫu email'));
        }
        const json = await res.json().catch(() => ({}));
        if (json?.template) {
          setEditing(json.template);
          upsertLocalTemplate(json.template);
        }
        notify(isPublished ? 'Đã lưu và xuất bản mẫu email thành công.' : 'Đã lưu bản nháp mẫu email.');
      } else {
        const res = await fetch('/api/cms/email-templates', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...formData, workspace: targetWorkspace }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(sanitizeErrorMessage(err.error, 'Lỗi tạo mẫu email'));
        }
        const json = await res.json().catch(() => ({}));
        if (json?.template) {
          setEditing(json.template);
          setDraftSeed(null);
          upsertLocalTemplate(json.template);
          if (targetWorkspace !== workspaceLocale) {
            onWorkspaceLocaleChange?.(targetWorkspace);
          }
        }
        notify(isPublished ? 'Đã tạo và xuất bản mẫu email thành công.' : 'Đã tạo bản nháp mẫu email.');
      }
      onRefresh?.();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '';
      const friendlyMessage = sanitizeErrorMessage(message, 'Không thể lưu mẫu email. Vui lòng thử lại.');
      notify(`Lỗi: ${friendlyMessage}`, 'error');
      throw new Error(friendlyMessage);
    } finally {
      setActionLoading(false);
    }
  };

  const publishItem = async (item: EmailTemplate) => {
    try {
      setActionLoading(true);
      const res = await fetch(`/api/cms/email-templates/${item.id}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(sanitizeErrorMessage(err.error, 'Lỗi xuất bản mẫu email'));
      }
      upsertLocalTemplate({ ...item, status: 'active' });
      notify('Đã xuất bản mẫu email thành công.');
      onRefresh?.();
    } catch (err: unknown) {
      const friendly = sanitizeErrorMessage(err instanceof Error ? err.message : '', 'Xuất bản thất bại.');
      notify(`Lỗi: ${friendly}`, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const duplicateItem = async (item: EmailTemplate) => {
    try {
      setActionLoading(true);
      const res = await fetch(`/api/cms/email-templates/${item.id}/duplicate`, {
        method: 'POST',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(sanitizeErrorMessage(err.error, 'Lỗi nhân bản mẫu email'));
      }
      notify('Đã nhân bản mẫu email thành công.');
      onRefresh?.();
    } catch (err: unknown) {
      const friendly = sanitizeErrorMessage(err instanceof Error ? err.message : '', 'Nhân bản thất bại.');
      notify(`Lỗi: ${friendly}`, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmTrash = async () => {
    if (!deleteTargets.length) return;
    try {
      setIsDeleting(true);
      const ids = deleteTargets.map((i) => i.id);
      const res = await fetch('/api/cms/email-templates/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(sanitizeErrorMessage(err.error, 'Lỗi chuyển mẫu email vào Thùng rác'));
      }
      const count = ids.length;
      setTemplatesByLocale((prev) => ({
        ...prev,
        [workspaceLocale]: (prev[workspaceLocale] || []).filter((t) => !ids.includes(t.id)),
      }));
      setSelected((prev) => prev.filter((id) => !ids.includes(id)));
      setDeleteTargets([]);
      notify(
        count === 1
          ? `Đã chuyển mẫu email "${deleteTargets[0].name}" vào Thùng rác.`
          : `Đã chuyển ${count} mẫu email vào Thùng rác.`
      );
      onRefresh?.();
    } catch (err: unknown) {
      const friendly = sanitizeErrorMessage(
        err instanceof Error ? err.message : '',
        'Không thể chuyển vào Thùng rác. Vui lòng thử lại.'
      );
      notify(`Lỗi: ${friendly}`, 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const openCreateSiblingTranslation = (sourceItem: EmailTemplate) => {
    const targetWorkspace: EmailWorkspace = sourceItem.workspace === 'vi' ? 'en' : 'vi';
    setEditing(null);
    setDraftSeed({
      workspace: targetWorkspace,
      name: targetWorkspace === 'en' ? `${sourceItem.name} (EN)` : `${sourceItem.name} (VI)`,
      event: sourceItem.event,
      audience: sourceItem.audience,
      subject: sourceItem.subject,
      content: sourceItem.content,
      sourceLocale: sourceItem.workspace,
    });
    setView('form');
  };

  const pageIds = useMemo(() => paginatedRows.map((item) => item.id), [paginatedRows]);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selected.includes(id));
  const isPageIndeterminate = pageIds.some((id) => selected.includes(id)) && !allPageSelected;

  const handleToggleSelectAllPage = () => {
    if (allPageSelected) {
      setSelected((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelected((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  return (
    <div className="space-y-5">
      {view === 'form' ? (
        <EmailTemplatesFormView
          key={editing?.id ?? (draftSeed ? `seed-${draftSeed.workspace}-${draftSeed.event}` : `new-${workspaceLocale}`)}
          templateToEdit={editing}
          draftSeed={draftSeed}
          workspaceLocale={workspaceLocale}
          onSave={save}
          onCancel={() => {
            setEditing(null);
            setDraftSeed(null);
            setView('list');
          }}
        />
      ) : (
        <>
          <CmsPageHeader
            icon={<MailCheck />}
            title="Mẫu email"
            description="Quản lý mẫu email song ngữ Tiếng Việt & Tiếng Anh cho các sự kiện hệ thống, biểu mẫu và CTA."
            actions={
              canCreate ? (
                <CmsButton
                  variant="primary"
                  size="sm"
                  leadingIcon={<Plus />}
                  onClick={() => {
                    setEditing(null);
                    setDraftSeed(null);
                    setView('form');
                  }}
                >
                  {workspaceLocale === 'en' ? 'Thêm mẫu email (EN)' : 'Thêm mẫu email'}
                </CmsButton>
              ) : undefined
            }
          />

          {/* Thanh chuyển đổi ngôn ngữ dữ liệu VI / EN */}
          {onWorkspaceLocaleChange && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CmsLocaleDataTabs value={workspaceLocale} onChange={handleLocaleSwitch} />
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                  Tiếng Việt: <strong className="text-orange-600">{templatesByLocale.vi.length}</strong> mẫu
                </span>
                <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                  Tiếng Anh: <strong className="text-blue-600">{templatesByLocale.en.length}</strong> mẫu
                </span>
              </div>
            </div>
          )}

          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="grid gap-3 md:grid-cols-12">
              <div className="relative flex items-center md:col-span-5">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Search className="size-4 text-slate-400" />
                </div>
                <span className="sr-only">Tìm mẫu email</span>
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm theo tên hoặc tiêu đề..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none focus:border-orange-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <select
                aria-label="Lọc sự kiện"
                value={event}
                onChange={(e) => setEvent(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 md:col-span-3"
              >
                <option value="all">Mọi sự kiện</option>
                {EMAIL_EVENTS.map((item) => (
                  <option value={item.value} key={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Lọc đối tượng"
                value={audience}
                onChange={(e) => setAudience(e.target.value as typeof audience)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 md:col-span-2"
              >
                <option value="all">Mọi đối tượng</option>
                <option value="customer">Khách hàng</option>
                <option value="internal">Nội bộ</option>
              </select>
              <select
                aria-label="Lọc trạng thái"
                value={status}
                onChange={(e) => setStatus(e.target.value as typeof status)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 md:col-span-2"
              >
                <option value="all">Mọi trạng thái</option>
                <option value="active">Đã xuất bản</option>
                <option value="draft">Bản nháp</option>
              </select>
            </div>

            {selected.length > 0 && canDelete && (
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <span>
                  <strong>{selected.length}</strong> mẫu đã chọn
                </span>
                <CmsButton
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    const toDelete = templates.filter((t) => selected.includes(t.id));
                    const systemItems = toDelete.filter(
                      (t) => t.isSystem || t.event === 'auth_activate' || t.event === 'auth_forgot_password'
                    );
                    if (systemItems.length > 0) {
                      notify(
                        `Không thể xóa các mẫu email hệ thống: ${systemItems.map((s) => `"${s.name}"`).join(', ')}.`,
                        'error'
                      );
                      return;
                    }
                    setDeleteTargets(toDelete);
                  }}
                  disabled={actionLoading || isDeleting}
                  leadingIcon={<Trash2 />}
                >
                  Chuyển vào thùng rác ({selected.length})
                </CmsButton>
              </div>
            )}
          </section>

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="cms-data-table w-full text-left">
                <thead>
                  <tr>
                    <th className="w-10 p-3 text-center">
                      <CmsSelectionCheckbox
                        checked={allPageSelected}
                        indeterminate={isPageIndeterminate}
                        onChange={handleToggleSelectAllPage}
                        label="Chọn tất cả trong trang"
                      />
                    </th>
                    <th className="p-3">Tên mẫu & Tiêu đề email</th>
                    <th className="p-3 hidden md:table-cell">Sự kiện & Đối tượng</th>
                    <th className="w-32 p-3 hidden lg:table-cell">Song ngữ</th>
                    <th className="w-32 p-3 hidden sm:table-cell">Trạng thái</th>
                    <th className="w-40 p-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-12 text-center text-sm text-slate-500">
                        Không có mẫu email phù hợp trong ngôn ngữ {workspaceLocale === 'en' ? 'Tiếng Anh (EN)' : 'Tiếng Việt (VI)'}.
                      </td>
                    </tr>
                  ) : (
                    paginatedRows.map((item) => {
                      const eventInfo = EMAIL_EVENTS.find((option) => option.value === item.event);
                      const state = TEMPLATE_STATUSES[item.status] || {
                        label: item.status,
                        className: 'bg-slate-100 text-slate-700',
                      };
                      const isSystemItem = Boolean(
                        item.isSystem || item.event === 'auth_activate' || item.event === 'auth_forgot_password'
                      );
                      const pairedSibling = pairedKeyMap.get(`${item.event}::${item.audience}`);
                      const otherLangCode = otherLocale.toUpperCase();

                      return (
                        <tr key={item.id}>
                          <td className="p-3 text-center">
                            <CmsSelectionCheckbox
                              checked={selected.includes(item.id)}
                              onChange={() =>
                                setSelected((ids) =>
                                  ids.includes(item.id) ? ids.filter((id) => id !== item.id) : [...ids, item.id]
                                )
                              }
                              label={`Chọn ${item.name}`}
                            />
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <button
                                type="button"
                                className="max-w-[280px] truncate text-left font-semibold text-slate-900 hover:text-orange-600 dark:text-white cursor-pointer"
                                onClick={() => {
                                  if (canEdit) {
                                    setEditing(item);
                                    setDraftSeed(null);
                                    setView('form');
                                  } else {
                                    setPreviewing(item);
                                  }
                                }}
                              >
                                {item.name}
                              </button>
                            </div>
                            <p className="mt-1 max-w-[320px] truncate text-[11px] text-slate-500">{item.subject}</p>
                          </td>
                          <td className="p-3 text-xs hidden md:table-cell">
                            <div className="font-medium text-slate-800 dark:text-slate-200">
                              {eventInfo ? eventInfo.label : item.event}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                              <span>{item.audience === 'customer' ? 'Khách hàng' : 'Nội bộ'}</span>
                              <span>•</span>
                              <button
                                type="button"
                                className="font-semibold text-orange-600 hover:underline cursor-pointer"
                                onClick={() => {
                                  void emailTemplateDependency.openDependencyInspector({
                                    id: item.id,
                                    label: item.name || `Mẫu email #${item.id}`,
                                  });
                                }}
                              >
                                Xem nơi dùng
                              </button>
                            </div>
                          </td>
                          <td className="p-3 hidden lg:table-cell">
                            {pairedSibling ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onWorkspaceLocaleChange?.(otherLocale);
                                  if (canEdit) {
                                    setEditing(pairedSibling);
                                    setDraftSeed(null);
                                    setView('form');
                                  }
                                }}
                                title={`Mở bản ${otherLangCode}: ${pairedSibling.name}`}
                                className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
                              >
                                <Globe className="size-3" />
                                <span>Có bản {otherLangCode}</span>
                              </button>
                            ) : canCreate ? (
                              <button
                                type="button"
                                onClick={() => openCreateSiblingTranslation(item)}
                                title={`Tạo bản dịch ${otherLangCode} từ mẫu này`}
                                className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-100 cursor-pointer dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
                              >
                                <Plus className="size-3" />
                                <span>Tạo bản {otherLangCode}</span>
                              </button>
                            ) : (
                              <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                Chưa có {otherLangCode}
                              </span>
                            )}
                          </td>
                          <td className="p-3 hidden sm:table-cell">
                            <span className={`rounded-md px-2 py-1 text-[11px] font-semibold ${state.className}`}>
                              {state.label}
                            </span>
                          </td>
                          <td className="p-3">
                            <div className="flex justify-end gap-1">
                              <CmsIconButton
                                size="sm"
                                aria-label="Xem trước"
                                title="Xem trước"
                                icon={<Eye />}
                                onClick={() => setPreviewing(item)}
                              />
                              <CmsIconButton
                                size="sm"
                                aria-label="Xem nơi sử dụng"
                                title="Xem nơi sử dụng"
                                icon={<Link2 />}
                                onClick={() => {
                                  void emailTemplateDependency.openDependencyInspector({
                                    id: item.id,
                                    label: item.name || `Mẫu email #${item.id}`,
                                  });
                                }}
                              />
                              {canCreate && (
                                <CmsIconButton
                                  size="sm"
                                  aria-label="Nhân bản"
                                  title="Nhân bản"
                                  icon={<Copy />}
                                  onClick={() => duplicateItem(item)}
                                />
                              )}
                              {canEdit && (
                                <CmsIconButton
                                  size="sm"
                                  aria-label="Sửa"
                                  title="Sửa"
                                  icon={<Edit />}
                                  onClick={() => {
                                    setEditing(item);
                                    setDraftSeed(null);
                                    setView('form');
                                  }}
                                />
                              )}
                              {canEdit && item.status === 'draft' && (
                                <CmsIconButton
                                  size="sm"
                                  aria-label="Xuất bản"
                                  title="Xuất bản"
                                  icon={<Check />}
                                  onClick={() => publishItem(item)}
                                />
                              )}
                              {canDelete && (
                                isSystemItem ? (
                                  <span title="Mẫu email hệ thống phục vụ vận hành, không thể xóa">
                                    <CmsIconButton
                                      size="sm"
                                      aria-label="Mẫu hệ thống (Không thể xóa)"
                                      disabled
                                      className="opacity-30 cursor-not-allowed"
                                      icon={<Trash2 />}
                                    />
                                  </span>
                                ) : (
                                  <CmsIconButton
                                    size="sm"
                                    variant="danger"
                                    aria-label="Xóa"
                                    title="Xóa mẫu email"
                                    icon={<Trash2 />}
                                    onClick={() => {
                                      void emailTemplateDependency.checkAndRequestDelete({
                                        id: item.id,
                                        label: item.name || `Mẫu email #${item.id}`,
                                      });
                                    }}
                                  />
                                )
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <CmsPagination
              currentPage={currentPage}
              pageSize={pageSize}
              totalCount={rows.length}
              itemLabel="mẫu email"
              onPageChange={setCurrentPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
            />
          </section>

          <EmailTemplatePreviewModal
            open={Boolean(previewing)}
            subject={previewing?.subject ?? ''}
            content={previewing?.content ?? ''}
            workspace={previewing?.workspace ?? workspaceLocale}
            onClose={() => setPreviewing(null)}
          />

          <EmailTemplateUsageModal
            template={usageTemplate}
            usages={usages}
            loading={loadingUsage}
            onClose={() => setUsageTemplate(null)}
          />

          <CmsTrashConfirmDialog
            open={deleteTargets.length > 0}
            entityLabel="mẫu email"
            items={deleteTargets.map((item) => ({
              id: item.id,
              label: item.name || `Mẫu email #${item.id}`,
              sublabel: item.subject || undefined,
            }))}
            busy={isDeleting}
            onClose={() => setDeleteTargets([])}
            onConfirm={() => void handleConfirmTrash()}
          />

          <CmsDependencyModal {...emailTemplateDependency.modalProps} />
        </>
      )}
    </div>
  );
};
